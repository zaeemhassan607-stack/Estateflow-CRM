from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


LeadStatus = Literal["new", "contacted", "qualified", "lost", "converted"]
LeadSource = Literal["website", "whatsapp", "phone", "property_portal", "referral", "walk_in", "other"]


class LeadBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr | None = None
    phone: str = Field(min_length=7, max_length=30)
    city: str | None = Field(default=None, max_length=80)
    interest: str | None = Field(default=None, max_length=160)
    budget: float | None = Field(default=None, gt=0, le=99999999999999)
    source: LeadSource = "other"
    status: LeadStatus = "new"
    notes: str | None = Field(default=None, max_length=3000)
    assigned_to_id: int | None = Field(default=None, ge=1)

    @field_validator("full_name", "phone")
    @classmethod
    def strip_required(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("email", "city", "interest", "notes")
    @classmethod
    def strip_optional(cls, value):
        return value.strip() or None if isinstance(value, str) else value


class LeadCreate(LeadBase):
    pass


class LeadUpdate(LeadBase):
    pass


class LeadRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str | None
    phone: str
    city: str | None
    interest: str | None
    budget: float | None
    source: str
    status: str
    notes: str | None
    assigned_to_id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
