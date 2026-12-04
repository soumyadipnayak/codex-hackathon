import os
from datetime import date
from unittest import TestCase, skipUnless
from unittest.mock import patch
from uuid import uuid4

import psycopg
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

from finbuddy_api.auth import require_subject
from finbuddy_api.main import app


DATABASE_URL = os.getenv("FINBUDDY_TEST_DATABASE_URL")


@skipUnless(DATABASE_URL, "set FINBUDDY_TEST_DATABASE_URL to a migrated disposable test database")
class FinancePostgresTests(TestCase):
    def setUp(self):
        self.alice = f"auth0|{uuid4()}"
        self.bob = f"auth0|{uuid4()}"
        self.subject = self.alice
        self.enterContext(patch.dict(os.environ, {
            "AUTH0_ISSUER": "https://tenant.example.com/",
            "AUTH0_AUDIENCE": "https://api.example.com",
            "DATABASE_URL": DATABASE_URL,
            "AUTH0_MANAGEMENT_CLIENT_ID": "test-client",
            "AUTH0_MANAGEMENT_CLIENT_SECRET": "test-secret",
        }))
        self.client = self.enterContext(TestClient(app))
        self.addCleanup(app.dependency_overrides.pop, require_subject, None)

    def sign_in(self):
        app.dependency_overrides[require_subject] = lambda: self.subject

    def onboarding(self):
        with psycopg.connect(DATABASE_URL) as db:
            today, = db.execute("SELECT (now() AT TIME ZONE 'UTC')::date").fetchone()
        month_index = today.year * 12 + today.month - 1
        months = [
            date((month_index - offset) // 12, (month_index - offset) % 12 + 1, 1).isoformat()
            for offset in range(1, 7)
        ]
        return {
            "monthlyIncomeMinor": 100000,
            "currency": "INR",
            "timeZone": "UTC",
            "monthlySpending": [
                {"month": month, "amountMinor": amount}
                for month, amount in zip(months, [5000, None, 0, 7000, None, 9000])
            ],
        }

    def onboard(self):
        response = self.client.put("/v1/me/onboarding", json=self.onboarding())
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_authorization_and_atomic_onboarding(self):
        self.assertEqual(self.client.get("/v1/me/bootstrap").status_code, 401)
        self.assertEqual(self.client.delete("/v1/me").status_code, 401)
        self.sign_in()
        self.assertFalse(self.client.get("/v1/me/bootstrap").json()["onboarded"])
        payload = self.onboarding()
        payload["monthlySpending"][0]["month"] = "2000-01-01"
        self.assertEqual(self.client.put("/v1/me/onboarding", json=payload).status_code, 422)
        payload = self.onboarding()
        payload["monthlySpending"][0]["amountMinor"] = None
        self.assertEqual(self.client.put("/v1/me/onboarding", json=payload).status_code, 422)
        self.assertFalse(self.client.get("/v1/me/bootstrap").json()["onboarded"])
        with psycopg.connect(DATABASE_URL) as db:
            self.assertIsNone(db.execute(
                "SELECT id FROM finbuddy.users WHERE auth_subject = %s", (self.alice,)
            ).fetchone())

        complete = self.onboard()
        self.assertTrue(complete["onboarded"])
        self.assertEqual(complete, self.onboard())
        self.assertEqual(len(complete["monthlySpending"]), 6)
        self.assertEqual(sum(row["amountMinor"] is None for row in complete["monthlySpending"]), 2)
        self.assertIn(0, [row["amountMinor"] for row in complete["monthlySpending"]])
        self.assertNotIn("monthly_expense", {category["id"] for category in complete["categories"]})
        self.assertEqual(self.client.get("/v1/me/expenses").json()["expenses"], [])

    def test_monthly_income_update_is_authorized_idempotent_and_preserves_history(self):
        self.assertEqual(self.client.put("/v1/me/income", json={"monthlyIncomeMinor": 0}).status_code, 401)
        self.sign_in()
        self.assertEqual(self.client.put("/v1/me/income", json={"monthlyIncomeMinor": 0}).status_code, 409)
        original = self.onboard()

        updated = self.client.put("/v1/me/income", json={"monthlyIncomeMinor": 0})
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json(), {"monthlyIncomeMinor": 0})
        self.assertEqual(
            self.client.put("/v1/me/income", json={"monthlyIncomeMinor": 0}).json(),
            updated.json(),
        )
        self.assertEqual(self.client.put(
            "/v1/me/income", json={"monthlyIncomeMinor": 9_007_199_254_740_992},
        ).status_code, 422)
        self.assertEqual(self.client.put(
            "/v1/me/income", json={"monthlyIncomeMinor": -1},
        ).status_code, 422)
        self.assertEqual(self.client.put(
            "/v1/me/income", json={"monthlyIncomeMinor": 100, "currency": "USD"},
        ).status_code, 422)

        snapshot = self.client.get("/v1/me/bootstrap").json()
        self.assertEqual(snapshot["monthlyIncomeMinor"], 0)
        self.assertEqual(snapshot["monthlySpending"], original["monthlySpending"])
        self.subject = self.bob
        self.onboard()
        self.assertEqual(
            self.client.put("/v1/me/income", json={"monthlyIncomeMinor": 120_000}).status_code,
            200,
        )
        self.subject = self.alice
        self.assertEqual(self.client.get("/v1/me/bootstrap").json()["monthlyIncomeMinor"], 0)

    def test_expense_pagination_isolation_and_repeat_create(self):
        self.sign_in()
        self.onboard()
        payload = {
            "id": str(uuid4()), "categoryId": "food", "title": "Lunch",
            "amountMinor": 18000, "currency": "INR", "occurredOn": "2026-11-30",
        }
        first = self.client.post("/v1/me/expenses", json=payload)
        self.assertEqual(first.status_code, 201, first.text)
        repeat = self.client.post("/v1/me/expenses", json=payload)
        self.assertEqual(repeat.status_code, 200)
        self.assertEqual(first.json(), repeat.json())
        self.assertEqual(self.client.post("/v1/me/expenses", json=payload | {"title": "Other"}).status_code, 409)
        self.assertEqual(self.client.post(
            "/v1/me/expenses", json=payload | {"categoryId": "monthly_expense"},
        ).status_code, 422)
        second = self.client.post("/v1/me/expenses", json=payload | {"id": str(uuid4())})
        self.assertEqual(second.status_code, 201)
        page = self.client.get("/v1/me/expenses", params={"limit": 1}).json()
        cursor = page["nextCursor"]
        following = self.client.get("/v1/me/expenses", params={
            "limit": 1, "beforeDate": cursor["occurredOn"], "beforeId": cursor["id"],
        }).json()
        self.assertEqual({page["expenses"][0]["id"], following["expenses"][0]["id"]},
                         {payload["id"], second.json()["id"]})
        path = f"/v1/me/expenses/{payload['id']}"
        self.subject = self.bob
        self.onboard()
        self.assertEqual(self.client.get("/v1/me/expenses").json()["expenses"], [])
        self.assertEqual(self.client.patch(path, json={"title": "Other"}).status_code, 404)
        self.assertEqual(self.client.delete(path).status_code, 404)
        self.assertEqual(self.client.put(f"{path}/deletion").status_code, 404)
        self.subject = self.alice
        changes = {"title": "Dinner", "expectedUpdatedAt": first.json()["updatedAt"]}
        edited = self.client.patch(path, json=changes).json()
        self.assertEqual(edited["title"], "Dinner")
        self.assertGreater(edited["updatedAt"], first.json()["updatedAt"])
        self.assertEqual(self.client.patch(path, json=changes).json(), edited)
        self.assertEqual(self.client.patch(path, json=changes | {"title": "Stale"}).status_code, 409)

        removed = self.client.put(f"{path}/deletion")
        self.assertEqual(removed.status_code, 200)
        deletion = removed.json()
        self.assertEqual(deletion["deletedAt"], deletion["updatedAt"])
        self.assertGreater(deletion["updatedAt"], edited["updatedAt"])
        self.assertEqual(self.client.put(f"{path}/deletion").json(), deletion)
        self.assertEqual(self.client.delete(path).status_code, 204)
        self.assertEqual(self.client.patch(path, json={"title": "Restored"}).status_code, 404)
        self.assertEqual(self.client.post("/v1/me/expenses", json=payload).status_code, 409)
        active = self.client.get("/v1/me/expenses").json()["expenses"]
        self.assertEqual([row["id"] for row in active], [second.json()["id"]])
        sync = self.client.get("/v1/me/expenses", params={"includeDeleted": True}).json()["expenses"]
        self.assertEqual(next(row for row in sync if row["id"] == payload["id"]), deletion)
        with psycopg.connect(DATABASE_URL) as db:
            self.assertTrue(db.execute("""
                SELECT deleted_at IS NOT NULL AND deleted_at = updated_at
                FROM finbuddy.expenses WHERE id = %s
            """, (payload["id"],)).fetchone()[0])
            estimate_id, = db.execute("""
                SELECT expenses.id FROM finbuddy.expenses JOIN finbuddy.users ON users.id = expenses.user_id
                WHERE users.auth_subject = %s AND category_id = 'monthly_expense' LIMIT 1
            """, (self.alice,)).fetchone()
        self.assertEqual(self.client.put(f"/v1/me/expenses/{estimate_id}/deletion").status_code, 404)

    def test_account_deletion_blocks_old_tokens_and_recovers(self):
        self.sign_in()
        self.onboard()
        with patch("finbuddy_api.finance.delete_auth0_user") as delete:
            delete.side_effect = HTTPException(503, "Pending")
            self.assertEqual(self.client.delete("/v1/me").status_code, 503)
            self.assertEqual(self.client.get("/v1/me/bootstrap").status_code, 410)
            with psycopg.connect(DATABASE_URL) as db:
                pending = db.execute("""
                    SELECT deletion_requested_at IS NOT NULL, deleted_at,
                           monthly_income_minor, onboarding_complete, user_category,
                           (SELECT count(*) FROM finbuddy.expenses WHERE user_id = users.id)
                    FROM finbuddy.users WHERE auth_subject = %s
                """, (self.alice,)).fetchone()
                self.assertEqual(pending, (True, None, None, None, None, 0))
            delete.side_effect = None
            self.assertEqual(self.client.delete("/v1/me").status_code, 204)
            self.assertEqual(self.client.delete("/v1/me").status_code, 204)
            self.assertEqual(delete.call_count, 2)
            self.assertEqual(delete.call_args.args[1], self.alice)
        self.assertEqual(self.client.put("/v1/me/onboarding", json=self.onboarding()).status_code, 410)
        with psycopg.connect(DATABASE_URL) as db:
            count, = db.execute("""
                SELECT count(*) FROM finbuddy.expenses
                WHERE user_id = (SELECT id FROM finbuddy.users WHERE auth_subject = %s)
            """, (self.alice,)).fetchone()
            self.assertEqual(count, 0)

    def test_deleted_social_identity_can_onboard_after_fresh_sign_in(self):
        self.subject = f"google-oauth2|{uuid4()}"
        self.sign_in()
        self.onboard()
        with patch("finbuddy_api.finance.delete_auth0_user"):
            self.assertEqual(self.client.delete("/v1/me").status_code, 204)
        self.assertEqual(self.client.get("/v1/me/bootstrap").status_code, 410)
        with psycopg.connect(DATABASE_URL) as db:
            cutoff, = db.execute(
                "SELECT deleted_at FROM finbuddy.users WHERE auth_subject = %s", (self.subject,)
            ).fetchone()

        authenticated_at = int(cutoff.timestamp() * 1000) + 1

        def fresh_sign_in(request: Request):
            request.state.authentication_time = authenticated_at
            return self.subject

        app.dependency_overrides[require_subject] = fresh_sign_in
        response = self.client.get("/v1/me/bootstrap")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["onboarded"])
        self.assertEqual(response.json()["monthlySpending"], [])
        self.onboard()
        self.assertEqual(self.client.get("/v1/me/expenses").json()["expenses"], [])

        authenticated_at -= 1
        self.assertEqual(self.client.get("/v1/me/bootstrap").status_code, 403)
        self.assertEqual(self.client.put("/v1/me/onboarding", json=self.onboarding()).status_code, 403)
        self.assertEqual(self.client.get("/v1/me/expenses").status_code, 403)
        self.assertEqual(self.client.delete("/v1/me").status_code, 403)
