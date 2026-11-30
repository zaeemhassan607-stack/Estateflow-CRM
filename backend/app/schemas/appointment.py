from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

AppointmentType = Literal["viewing", "meeting", "call", "other"]
AppointmentStatus = Literal["scheduled", "completed", "cancelled", "no_show"]

class AppointmentBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    appointment_type: AppointmentType = "viewing"
    starts_at: datetime
    ends_at: datetime | None = None
    status: AppointmentStatus = "scheduled"
    location: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=3000)
    lead_id: int | None = Field(default=None, ge=1)
    contact_id: int | None = Field(default=None, ge=1)
    property_id: int | None = Field(default=None, ge=1)
    assigned_to_id: int | None = Field(default=None, ge=1)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be blank")
        return value

    @field_validator("location", "notes")
    @classmethod
    def clean_optional(cls, value):
        return value.strip() or None if isinstance(value, str) else value

    @field_validator("ends_at")
    @classmethod
    def validate_end(cls, value, info):
        start = info.data.get("starts_at")
        if value is not None and start is not None and value <= start:
            raise ValueError("End time must be after start time")
        return value

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(AppointmentBase):
    pass

class AppointmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    appointment_type: str
    starts_at: datetime
    ends_at: datetime | None
    status: str
    location: str | None
    notes: str | None
    lead_id: int | None
    contact_id: int | None
    property_id: int | None
    assigned_to_id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
