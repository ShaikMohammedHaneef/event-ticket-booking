from datetime import datetime
from decimal import Decimal
from uuid import UUID


from pydantic import BaseModel, ConfigDict, Field


class BookingCreateRequest(BaseModel):
    tickets: int = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    event_id: UUID
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime
    cancelled_at: datetime | None


class BookingEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    ticket_price: Decimal


class MyBookingResponse(BookingResponse):
    event: BookingEventResponse