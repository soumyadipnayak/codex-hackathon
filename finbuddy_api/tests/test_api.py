from datetime import datetime, timedelta, timezone
from unittest import TestCase
from unittest.mock import patch

import jwt
import psycopg
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt.algorithms import RSAAlgorithm
from pydantic import ValidationError

from finbuddy_api.finance_models import MonthlyIncomeUpdate
from finbuddy_api.main import app

ISSUER = "https://tenant.example.com/"
CUSTOM_ISSUER = "https://auth.example.com/"
AUDIENCE = "https://api.example.com"
DATABASE_URL = "postgresql://finbuddy_api:test@localhost/finbuddy"
HEALTH_DB_TOKEN = "test-operations-token"
HEALTH_HEADERS = {"Authorization": f"Bearer {HEALTH_DB_TOKEN}"}


class ApiTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.signer = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        cls.other_signer = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public_key = RSAAlgorithm.to_jwk(cls.signer.public_key(), as_dict=True)
        cls.jwks = {"keys": [public_key | {"kid": "test"}]}

    def setUp(self):
        self.enterContext(
            patch.dict(
                "os.environ",
                {
                    "AUTH0_ISSUER": ISSUER, "AUTH0_AUDIENCE": AUDIENCE,
                    "DATABASE_URL": DATABASE_URL, "HEALTH_DB_TOKEN": HEALTH_DB_TOKEN,
                },
            )
        )
        self.client = self.enterContext(TestClient(app))

    def token(self, *, signer=None, **claims):
        payload = {
            "iss": ISSUER,
            "aud": AUDIENCE,
            "sub": "auth0|test-user",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=1),
        }
        return jwt.encode(
            payload | claims, signer or self.signer, algorithm="RS256", headers={"kid": "test"}
        )

    def test_monthly_income_payload_accepts_zero_and_rejects_invalid_amounts(self):
        for amount in (0, 9_007_199_254_740_991):
            with self.subTest(amount=amount):
                self.assertEqual(
                    MonthlyIncomeUpdate.model_validate({"monthlyIncomeMinor": amount}).monthly_income_minor,
                    amount,
                )
        for amount in (-1, 9_007_199_254_740_992, 1.5, True):
            with self.subTest(amount=amount), self.assertRaises(ValidationError):
                MonthlyIncomeUpdate.model_validate({"monthlyIncomeMinor": amount})
        with self.assertRaises(ValidationError):
            MonthlyIncomeUpdate.model_validate({"monthlyIncomeMinor": 100, "currency": "USD"})

    def get_subject(self, token):
        return self.client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})

    def test_auth0_access_token(self):
        with patch.object(app.state.jwks, "fetch_data", return_value=self.jwks):
            response = self.get_subject(self.token(aud=[AUDIENCE, f"{ISSUER}userinfo"]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"sub": "auth0|test-user"})

    def test_auth0_custom_domain_keeps_the_same_finance_account(self):
        with (
            patch.dict("os.environ", {"AUTH0_CUSTOM_ISSUER": CUSTOM_ISSUER}),
            TestClient(app) as client,
            patch.object(app.state.jwks, "fetch_data", return_value=self.jwks),
            patch("finbuddy_api.finance.read_account", return_value=None) as read_account,
            patch("finbuddy_api.finance.bootstrap_response", return_value={"onboarded": False, "categories": []}),
            patch("finbuddy_api.finance.psycopg.connect"),
        ):
            for issuer in (ISSUER, CUSTOM_ISSUER):
                with self.subTest(issuer=issuer):
                    token = self.token(iss=issuer, aud=[AUDIENCE, f"{issuer}userinfo"])
                    response = client.get("/v1/me/bootstrap", headers={"Authorization": f"Bearer {token}"})
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(read_account.call_args.args[1], (ISSUER, "auth0|test-user"))

            for token in (
                self.token(iss=CUSTOM_ISSUER, signer=self.other_signer),
                self.token(iss=CUSTOM_ISSUER, aud="wrong-audience"),
                self.token(iss=CUSTOM_ISSUER.rstrip("/")),
                self.token(iss="https://other.example.com/"),
            ):
                response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
                self.assertEqual(response.status_code, 401)

    def test_invalid_tokens(self):
        expired = datetime.now(timezone.utc) - timedelta(minutes=1)
        with patch.object(app.state.jwks, "fetch_data", return_value=self.jwks):
            for token in (
                self.token(aud="the-native-client-id"),
                self.token(iss="https://other.example.com/"),
                self.token(exp=expired),
                self.token(sub=" "),
                self.token(gty="client-credentials"),
                self.token(sub="finbuddy-service@clients"),
                self.token(signer=self.other_signer),
                "malformed",
            ):
                with self.subTest():
                    self.assertEqual(self.get_subject(token).status_code, 401)
        response = self.client.get("/auth/me")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.headers["WWW-Authenticate"], "Bearer")

    def test_auth0_key_endpoint_unavailable(self):
        with patch.object(app.state.jwks, "fetch_data", side_effect=jwt.PyJWKClientConnectionError):
            self.assertEqual(self.get_subject(self.token()).status_code, 503)

    def test_database_health_requires_operations_token_before_connecting(self):
        with patch("finbuddy_api.main.psycopg.connect") as connect:
            for headers in ({}, {"Authorization": "Bearer wrong"}, {"Authorization": f"Bearer {self.token()}"}):
                with self.subTest(headers_present=bool(headers)):
                    response = self.client.get("/health/db", headers=headers)
                    self.assertEqual(response.status_code, 401)
                    self.assertEqual(response.headers["WWW-Authenticate"], "Bearer")
            self.assertEqual(self.client.get("/health").json(), {"status": "ok"})
            connect.assert_not_called()

    def test_database_health_is_disabled_without_token(self):
        with (
            patch.object(app.state.settings, "health_db_token", None),
            patch("finbuddy_api.main.psycopg.connect") as connect,
        ):
            self.assertEqual(self.client.get("/health/db", headers=HEALTH_HEADERS).status_code, 404)
            connect.assert_not_called()

    def test_database_success_and_wrong_target(self):
        with patch("finbuddy_api.main.psycopg.connect") as connect:
            connection = connect.return_value.__enter__.return_value
            fetchone = connection.execute.return_value.fetchone
            fetchone.return_value = ("finbuddy", "finbuddy_api")
            self.assertEqual(self.client.get("/health/db", headers=HEALTH_HEADERS).json(), {"status": "ok"})
            connect.assert_called_once_with(DATABASE_URL, connect_timeout=10, autocommit=True)
            for result in (
                ("neondb", "finbuddy_api"),
                ("finbuddy", "owner"),
            ):
                with self.subTest(result=result):
                    fetchone.return_value = result
                    self.assertEqual(self.client.get("/health/db", headers=HEALTH_HEADERS).status_code, 503)

    def test_database_failure_does_not_expose_connection_details(self):
        with patch(
            "finbuddy_api.main.psycopg.connect", side_effect=psycopg.OperationalError(DATABASE_URL)
        ):
            with self.assertLogs("finbuddy_api.main", level="WARNING") as logs:
                response = self.client.get("/health/db", headers=HEALTH_HEADERS)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"detail": "Database is unavailable"})
        self.assertNotIn(DATABASE_URL, "\n".join(logs.output))
        self.assertEqual(self.client.get("/health").json(), {"status": "ok"})
