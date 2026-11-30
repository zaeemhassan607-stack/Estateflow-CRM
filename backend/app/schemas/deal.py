from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

DealStage = Literal["qualification", "viewing", "offer", "negotiation", "won", "lost"]

class DealBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    lead_id: int = Field(ge=1)
    property_id: int | None = Field(default=None, ge=1)
    value: float = Field(gt=0, le=99999999999999)
    stage: DealStage = "qualification"
    expected_close_date: date | None = None
    notes: str | None = Field(default=None, max_length=3000)
    assigned_to_id: int | None = Field(default=None, ge=1)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be blank")
        return value

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value):
        return value.strip() or None if isinstance(value, str) else value

class DealCreate(DealBase):
    pass

class DealUpdate(DealBase):
    pass

class DealRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    lead_id: int
    property_id: int | None
    value: float
    stage: str
    expected_close_date: date | None
    notes: str | None
    assigned_to_id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
