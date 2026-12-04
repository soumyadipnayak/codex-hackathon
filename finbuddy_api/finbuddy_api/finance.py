import logging
from collections.abc import Iterator
from datetime import date
from typing import Annotated
from uuid import UUID

import psycopg
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from psycopg import sql
from psycopg.rows import dict_row

from .auth import require_subject
from .finance_models import (
    Bootstrap, Expense, ExpenseCursor, ExpenseInput, ExpensePage, ExpenseUpdate, MonthlyIncomeResponse,
    MonthlyIncomeUpdate, OnboardingRequest,
)
from .management import delete_auth0_user

router = APIRouter(prefix="/v1/me")
logger = logging.getLogger(__name__)
Subject = Annotated[str, Depends(require_subject)]
expense_columns = sql.SQL(
    "id, category_id, title, amount_minor, currency, occurred_on, created_at, updated_at, deleted_at"
)


def connect_database(request: Request) -> Iterator[psycopg.Connection]:
    try:
        with psycopg.connect(
            request.app.state.settings.database_url.get_secret_value(),
            connect_timeout=10,
            row_factory=dict_row,
        ) as connection:
            yield connection
    except (psycopg.OperationalError, psycopg.errors.UndefinedTable, psycopg.errors.UndefinedColumn) as error:
        logger.warning("Finance database unavailable (%s)", type(error).__name__)
        raise HTTPException(503, "Finance database is unavailable") from error


Database = Annotated[psycopg.Connection, Depends(connect_database, scope="function")]


def identity(request: Request, subject: str) -> tuple[str, str]:
    return str(request.app.state.settings.auth0_issuer), subject


def read_account(db: psycopg.Connection, owner: tuple[str, str], *, lock: bool = False):
    lock_clause = sql.SQL(" FOR UPDATE") if lock else sql.SQL("")
    return db.execute(
        sql.SQL("""
            SELECT id, currency, time_zone, monthly_income_minor, user_category,
                   onboarding_complete, deletion_requested_at, deleted_at, sign_in_after
            FROM finbuddy.users WHERE auth_issuer = %s AND auth_subject = %s
        """) + lock_clause,
        owner,
    ).fetchone()


def signed_in_after(request: Request, cutoff) -> bool:
    authenticated_at = getattr(request.state, "authentication_time", None)
    return authenticated_at is not None and authenticated_at > cutoff.timestamp() * 1000


def require_active(request: Request, account):
    if account:
        if account["deletion_requested_at"] is not None:
            raise HTTPException(410, "This account is being deleted or has been deleted")
        if account["sign_in_after"] is not None and not signed_in_after(request, account["sign_in_after"]):
            raise HTTPException(403, "Sign in again to access the new account")
    return account


def require_onboarded(request: Request, account):
    if not require_active(request, account) or account["onboarding_complete"] is None:
        raise HTTPException(409, "Complete onboarding first")
    return account


def onboarding_rows(db: psycopg.Connection, account_id: UUID):
    return db.execute("""
        SELECT occurred_on AS month, amount_minor FROM finbuddy.expenses
        WHERE user_id = %s AND category_id = 'monthly_expense' ORDER BY occurred_on
    """, (account_id,)).fetchall()


def bootstrap_response(db: psycopg.Connection, account) -> Bootstrap:
    categories = db.execute("""
        SELECT id, label FROM finbuddy.categories WHERE id <> 'monthly_expense' ORDER BY id
    """).fetchall()
    if not account:
        return Bootstrap(onboarded=False, categories=categories)
    return Bootstrap(
        onboarded=account["onboarding_complete"] is not None,
        onboarding_complete=account["onboarding_complete"],
        currency=account["currency"],
        time_zone=account["time_zone"],
        monthly_income_minor=account["monthly_income_minor"],
        user_category=account["user_category"],
        monthly_spending=onboarding_rows(db, account["id"]),
        categories=categories,
    )


@router.get("/bootstrap")
def bootstrap(request: Request, subject: Subject, db: Database) -> Bootstrap:
    account = read_account(db, identity(request, subject))
    if account and account["deleted_at"] is not None and signed_in_after(request, account["deleted_at"]):
        return bootstrap_response(db, None)
    return bootstrap_response(db, require_active(request, account))


@router.put("/onboarding")
def onboard(payload: OnboardingRequest, request: Request, subject: Subject, db: Database) -> Bootstrap:
    owner = identity(request, subject)
    db.execute("""
        INSERT INTO finbuddy.users (auth_issuer, auth_subject, currency, time_zone)
        VALUES (%s, %s, %s, %s) ON CONFLICT (auth_issuer, auth_subject) DO NOTHING
    """, (*owner, payload.currency, payload.time_zone))
    account = read_account(db, owner, lock=True)
    if account["deleted_at"] is not None and signed_in_after(request, account["deleted_at"]):
        db.execute("""
            UPDATE finbuddy.users
            SET sign_in_after = deleted_at, deletion_requested_at = NULL, deleted_at = NULL, created_at = now()
            WHERE id = %s
        """, (account["id"],))
        account = read_account(db, owner)
    account = require_active(request, account)
    submitted = {row.month: row.amount_minor for row in payload.monthly_spending}
    if account["onboarding_complete"] is not None:
        saved = {row["month"]: row["amount_minor"] for row in onboarding_rows(db, account["id"])}
        if (
            submitted == saved
            and payload.currency == account["currency"]
            and payload.time_zone == account["time_zone"]
            and payload.monthly_income_minor == account["monthly_income_minor"]
        ):
            return bootstrap_response(db, account)
        raise HTTPException(409, "Onboarding has already been completed")

    try:
        months = db.execute("""
            SELECT (
                date_trunc('month', now() AT TIME ZONE %s) - make_interval(months => n)
            )::date AS month FROM generate_series(1, 6) AS n
        """, (payload.time_zone,)).fetchall()
    except psycopg.errors.InvalidParameterValue as error:
        raise HTTPException(422, "Unsupported time zone") from error
    if set(submitted) != {row["month"] for row in months}:
        raise HTTPException(422, "Use the previous six completed calendar months")

    with db.cursor() as cursor:
        cursor.executemany("""
            INSERT INTO finbuddy.expenses (user_id, category_id, title, amount_minor, currency, occurred_on)
            VALUES (%s, 'monthly_expense', 'Monthly expense', %s, %s, %s)
        """, [(account["id"], amount, payload.currency, month) for month, amount in submitted.items()])
    db.execute("""
        UPDATE finbuddy.users SET monthly_income_minor = %s, currency = %s, time_zone = %s,
            onboarding_complete = now() WHERE id = %s
    """, (payload.monthly_income_minor, payload.currency, payload.time_zone, account["id"]))
    return bootstrap_response(db, read_account(db, owner))


@router.put("/income")
def update_monthly_income(
    payload: MonthlyIncomeUpdate, request: Request, subject: Subject, db: Database,
) -> MonthlyIncomeResponse:
    account = require_onboarded(request, read_account(db, identity(request, subject), lock=True))
    db.execute(
        "UPDATE finbuddy.users SET monthly_income_minor = %s WHERE id = %s",
        (payload.monthly_income_minor, account["id"]),
    )
    return MonthlyIncomeResponse(monthly_income_minor=payload.monthly_income_minor)


@router.get("/expenses")
def list_expenses(
    request: Request, subject: Subject, db: Database,
    limit: Annotated[int, Query(ge=1, le=100)] = 40,
    before_date: Annotated[date | None, Query(alias="beforeDate")] = None,
    before_id: Annotated[UUID | None, Query(alias="beforeId")] = None,
    include_deleted: Annotated[bool, Query(alias="includeDeleted")] = False,
) -> ExpensePage:
    if (before_date is None) != (before_id is None):
        raise HTTPException(422, "Supply both beforeDate and beforeId")
    account = require_active(request, read_account(db, identity(request, subject)))
    if account is None:
        return ExpensePage(expenses=[], next_cursor=None)
    query = sql.SQL("""
        SELECT {} FROM finbuddy.expenses WHERE user_id = %s AND category_id <> 'monthly_expense'
    """).format(expense_columns)
    if not include_deleted:
        query += sql.SQL(" AND deleted_at IS NULL")
    parameters = [account["id"]]
    if before_date is not None:
        query += sql.SQL(" AND (occurred_on, id) < (%s, %s)")
        parameters.extend([before_date, before_id])
    rows = db.execute(
        query + sql.SQL(" ORDER BY occurred_on DESC, id DESC LIMIT %s"),
        [*parameters, limit + 1],
    ).fetchall()
    page = rows[:limit]
    cursor = None
    if len(rows) > limit:
        cursor = ExpenseCursor(occurred_on=page[-1]["occurred_on"], id=page[-1]["id"])
    return ExpensePage(expenses=page, next_cursor=cursor)


@router.post("/expenses", status_code=201)
def create_expense(
    payload: ExpenseInput, request: Request, subject: Subject, db: Database, response: Response,
) -> Expense:
    account = require_onboarded(request, read_account(db, identity(request, subject), lock=True))
    if payload.currency != account["currency"]:
        raise HTTPException(422, "Use the account currency")
    values = (payload.id, payload.category_id, payload.title, payload.amount_minor, payload.currency,
              payload.occurred_on)
    row = db.execute(sql.SQL("""
        INSERT INTO finbuddy.expenses (user_id, id, category_id, title, amount_minor, currency, occurred_on)
        VALUES (%s, %s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING RETURNING {}
    """).format(expense_columns), (account["id"], *values)).fetchone()
    if row is None:
        row = db.execute(sql.SQL("""
            SELECT {} FROM finbuddy.expenses WHERE user_id = %s AND id = %s
            AND category_id <> 'monthly_expense' AND deleted_at IS NULL
        """).format(expense_columns), (account["id"], payload.id)).fetchone()
        if row is None or any(row[key] != value for key, value in payload.model_dump().items()):
            raise HTTPException(409, "Expense ID is already in use")
        response.status_code = 200
    return Expense.model_validate(row)


@router.patch("/expenses/{expense_id}")
def update_expense(
    expense_id: UUID, payload: ExpenseUpdate, request: Request, subject: Subject, db: Database,
) -> Expense:
    account = require_onboarded(request, read_account(db, identity(request, subject), lock=True))
    row = db.execute(sql.SQL("""
        SELECT {} FROM finbuddy.expenses WHERE user_id = %s AND id = %s
        AND category_id <> 'monthly_expense' AND deleted_at IS NULL
    """).format(expense_columns), (account["id"], expense_id)).fetchone()
    if row is None:
        raise HTTPException(404, "Expense not found")

    changes = payload.model_dump(exclude_unset=True, exclude={"expected_updated_at"})
    if all(row[field] == value for field, value in changes.items()):
        return Expense.model_validate(row)
    if payload.expected_updated_at is not None and payload.expected_updated_at != row["updated_at"]:
        raise HTTPException(409, "Expense has changed since it was loaded")

    assignments = sql.SQL(", ").join(sql.SQL("{} = %s").format(sql.Identifier(field)) for field in changes)
    row = db.execute(sql.SQL("""
        UPDATE finbuddy.expenses SET {}, updated_at = statement_timestamp()
        WHERE user_id = %s AND id = %s AND category_id <> 'monthly_expense' RETURNING {}
    """).format(assignments, expense_columns), (*changes.values(), account["id"], expense_id)).fetchone()
    if row is None:
        raise HTTPException(404, "Expense not found")
    return Expense.model_validate(row)


def mark_expense_deleted(db: psycopg.Connection, account_id: UUID, expense_id: UUID) -> Expense:
    row = db.execute(sql.SQL("""
        UPDATE finbuddy.expenses SET deleted_at = statement_timestamp(), updated_at = statement_timestamp()
        WHERE user_id = %s AND id = %s AND category_id <> 'monthly_expense' AND deleted_at IS NULL
        RETURNING {}
    """).format(expense_columns), (account_id, expense_id)).fetchone()
    if row is None:
        row = db.execute(sql.SQL("""
            SELECT {} FROM finbuddy.expenses WHERE user_id = %s AND id = %s
            AND category_id <> 'monthly_expense'
        """).format(expense_columns), (account_id, expense_id)).fetchone()
    if row is None:
        raise HTTPException(404, "Expense not found")
    return Expense.model_validate(row)


@router.put("/expenses/{expense_id}/deletion")
def delete_expense_with_timestamp(expense_id: UUID, request: Request, subject: Subject, db: Database) -> Expense:
    account = require_onboarded(request, read_account(db, identity(request, subject), lock=True))
    return mark_expense_deleted(db, account["id"], expense_id)


@router.delete("/expenses/{expense_id}", status_code=204)
def delete_expense(expense_id: UUID, request: Request, subject: Subject, db: Database) -> Response:
    account = require_onboarded(request, read_account(db, identity(request, subject), lock=True))
    mark_expense_deleted(db, account["id"], expense_id)
    return Response(status_code=204)


@router.delete("", status_code=204)
def delete_account(request: Request, subject: Subject, db: Database) -> Response:
    settings = request.app.state.settings
    secret = settings.auth0_management_client_secret
    if not settings.auth0_management_client_id or not secret or not secret.get_secret_value().strip():
        raise HTTPException(503, "Account deletion is not configured")
    owner = identity(request, subject)
    db.execute("""
        INSERT INTO finbuddy.users (auth_issuer, auth_subject, currency, time_zone)
        VALUES (%s, %s, 'INR', 'UTC') ON CONFLICT (auth_issuer, auth_subject) DO NOTHING
    """, owner)
    account = read_account(db, owner, lock=True)
    if account["sign_in_after"] is not None and not signed_in_after(request, account["sign_in_after"]):
        raise HTTPException(403, "Sign in again to access the new account")
    if account["deleted_at"] is not None:
        return Response(status_code=204)
    # Purge under the account lock before Auth0 can revoke the user's credentials.
    db.execute("DELETE FROM finbuddy.expenses WHERE user_id = %s", (account["id"],))
    db.execute("""
        UPDATE finbuddy.users
        SET deletion_requested_at = COALESCE(deletion_requested_at, now()),
            monthly_income_minor = NULL, user_category = NULL, onboarding_complete = NULL,
            currency = 'INR', time_zone = 'UTC'
        WHERE id = %s
    """, (account["id"],))
    db.commit()

    account = read_account(db, owner, lock=True)
    if account["deleted_at"] is not None:
        return Response(status_code=204)
    if account["deletion_requested_at"] is None or (
        account["sign_in_after"] is not None and not signed_in_after(request, account["sign_in_after"])
    ):
        raise HTTPException(409, "The earlier deletion has already completed")
    delete_auth0_user(settings, subject)
    db.execute("""
        UPDATE finbuddy.users SET deleted_at = COALESCE(deleted_at, now())
        WHERE id = %s
    """, (account["id"],))
    return Response(status_code=204)
