from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict, field_validator


class EventCreateRequest(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=3, max_length=150)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    starts_at: datetime
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    total_seats: int = Field(gt=0)

    @field_validator("event_code", "name", "venue", "category", mode="before")
    @classmethod
    def strip_text_fields(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


    @field_validator("starts_at")
    @classmethod
    def validate_event_date(cls, value: datetime) -> datetime:
        from datetime import timezone

        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date must be in the future")

        return value



class EventUpdateRequest(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=3, max_length=150)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    starts_at: datetime
    ticket_price: Decimal = Field(
        ge=0,
        max_digits=10,
        decimal_places=2
    )

    @field_validator(
        "event_code", "name", "venue", "category",
        mode="before"
    )
    @classmethod
    def strip_text_fields(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("starts_at")
    @classmethod
    def validate_event_date(cls, value: datetime) -> datetime:
        from datetime import timezone

        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date must be in the future")

        return value


class AddSeatsRequest(BaseModel):
    seats: int = Field(gt=0)



class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    ticket_price: Decimal
    total_seats: int
    available_seats: int
    is_deleted: bool
    created_at: datetime
    updated_at: datetime