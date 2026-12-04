from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


Amount = Annotated[int, Field(strict=True, ge=0, le=9_007_199_254_740_991)]
ExpenseAmount = Annotated[int, Field(strict=True, gt=0, le=9_007_199_254_740_991)]
Currency = Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
ExpenseCategory = Literal["food", "bills", "rent", "misc"]


class MonthlySpending(ApiModel):
    month: date
    amount_minor: Amount | None


class OnboardingRequest(ApiModel):
    monthly_income_minor: Amount
    currency: Currency
    time_zone: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    monthly_spending: Annotated[list[MonthlySpending], Field(min_length=6, max_length=6)]

    @model_validator(mode="after")
    def validate_monthly_spending(self):
        months = {row.month for row in self.monthly_spending}
        if len(months) != 6 or any(month.day != 1 for month in months):
            raise ValueError("Supply six distinct months using the first day of each month")
        if sum(row.amount_minor is not None for row in self.monthly_spending) < 4:
            raise ValueError("Supply spending totals for at least four months")
        return self


class MonthlyIncomeUpdate(ApiModel):
    monthly_income_minor: Amount


class MonthlyIncomeResponse(ApiModel):
    monthly_income_minor: Amount


class Category(ApiModel):
    id: str
    label: str


class Bootstrap(ApiModel):
    onboarded: bool
    onboarding_complete: datetime | None = None
    currency: Currency | None = None
    time_zone: str | None = None
    user_category: str | None = None
    monthly_income_minor: Amount | None = None
    monthly_spending: list[MonthlySpending] = Field(default_factory=list)
    categories: list[Category]


class ExpenseInput(ApiModel):
    id: UUID
    category_id: ExpenseCategory
    title: Title
    amount_minor: ExpenseAmount
    currency: Currency
    occurred_on: date


class Expense(ExpenseInput):
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None


class ExpenseUpdate(ApiModel):
    category_id: ExpenseCategory | None = None
    title: Title | None = None
    amount_minor: ExpenseAmount | None = None
    occurred_on: date | None = None
    expected_updated_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def validate_changes(self):
        changes = self.model_dump(exclude_unset=True, exclude={"expected_updated_at"})
        if not changes or any(value is None for value in changes.values()):
            raise ValueError("Supply at least one expense field and omit unchanged fields")
        return self


class ExpenseCursor(ApiModel):
    occurred_on: date
    id: UUID


class ExpensePage(ApiModel):
    expenses: list[Expense]
    next_cursor: ExpenseCursor | None
