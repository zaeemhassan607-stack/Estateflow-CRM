from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


PropertyType = Literal["house", "apartment", "plot", "commercial", "office", "farmhouse"]
ListingType = Literal["sale", "rent"]
PropertyStatus = Literal["available", "reserved", "sold", "rented"]


class PropertyBase(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    property_type: PropertyType
    listing_type: ListingType
    price: float = Field(gt=0, le=999999999999)
    bedrooms: int | None = Field(default=None, ge=0, le=100)
    bathrooms: int | None = Field(default=None, ge=0, le=100)
    area_value: float | None = Field(default=None, gt=0, le=999999999)
    area_unit: Literal["Marla", "Kanal", "Sq Ft", "Sq Yd"] = "Marla"
    city: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=160)
    address: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, max_length=3000)
    status: PropertyStatus = "available"
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("title", "city", "location")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        value = value.strip()
        if not value.startswith(("https://", "http://")):
            raise ValueError("Image URL must start with http:// or https://")
        return value


class PropertyCreate(PropertyBase):
    pass


class PropertyUpdate(PropertyBase):
    pass


class PropertyRead(PropertyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    currency: str
    created_by_id: int
    created_at: datetime
    updated_at: datetime
