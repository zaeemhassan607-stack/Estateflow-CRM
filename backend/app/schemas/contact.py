from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


ContactType = Literal["buyer", "seller", "tenant", "landlord", "investor", "partner", "other"]


class ContactBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr | None = None
    phone: str = Field(min_length=7, max_length=30)
    city: str | None = Field(default=None, max_length=80)
    contact_type: ContactType = "buyer"
    company: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=3000)
    linked_lead_id: int | None = Field(default=None, ge=1)

    @field_validator("full_name", "phone")
    @classmethod
    def clean_required(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("email", "city", "company", "notes")
    @classmethod
    def clean_optional(cls, value):
        return value.strip() or None if isinstance(value, str) else value


class ContactCreate(ContactBase):
    pass


class ContactUpdate(ContactBase):
    pass


class ContactRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str | None
    phone: str
    city: str | None
    contact_type: str
    company: str | None
    notes: str | None
    linked_lead_id: int | None
    created_by_id: int
    created_at: datetime
    updated_at: datetime
