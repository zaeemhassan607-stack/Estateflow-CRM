from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

TaskStatus = Literal["pending", "in_progress", "completed", "cancelled"]
TaskPriority = Literal["low", "medium", "high", "urgent"]

class TaskBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=3000)
    status: TaskStatus = "pending"
    priority: TaskPriority = "medium"
    due_date: date | None = None
    lead_id: int | None = Field(default=None, ge=1)
    contact_id: int | None = Field(default=None, ge=1)
    deal_id: int | None = Field(default=None, ge=1)
    assigned_to_id: int | None = Field(default=None, ge=1)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be blank")
        return value

    @field_validator("description")
    @classmethod
    def clean_description(cls, value):
        return value.strip() or None if isinstance(value, str) else value

class TaskCreate(TaskBase):
    pass

class TaskUpdate(TaskBase):
    pass

class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: str | None
    status: str
    priority: str
    due_date: date | None
    lead_id: int | None
    contact_id: int | None
    deal_id: int | None
    assigned_to_id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
