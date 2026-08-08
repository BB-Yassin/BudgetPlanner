import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from database import categories


class ExpenseIn(BaseModel):
    amount: float = Field(gt=0)
    category: str
    note: str = ""
    date: datetime.date

    @field_validator("category")
    @classmethod
    def _cat(cls, v: str) -> str:
        v = v.strip()
        if v not in categories():
            raise ValueError(f"category must be one of {categories()}")
        return v


class ExpenseUpdate(BaseModel):
    amount: Optional[float] = Field(default=None, gt=0)
    category: Optional[str] = None
    note: Optional[str] = None
    date: Optional[datetime.date] = None

    @field_validator("category")
    @classmethod
    def _cat(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if v not in categories():
            raise ValueError(f"category must be one of {categories()}")
        return v


class BudgetIn(BaseModel):
    amount: float = Field(gt=0)


class SettingsIn(BaseModel):
    payday_day: int = Field(ge=1, le=28)


class SavingsAdjustIn(BaseModel):
    delta: float = Field(gt=0)
    direction: Literal["add", "subtract"] = "add"