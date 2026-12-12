from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.repositories.event_repository import EventRepository
from app.repositories.booking_repository import BookingRepository


class BookingService:

    @staticmethod
    def book_tickets(db: Session, event_id, user_id, tickets: int):
        event = EventRepository.get_by_id(db, event_id)

        if not event or event.is_deleted:
            raise HTTPException(status_code=404, detail="Event not found")

        if event.starts_at <= datetime.now(timezone.utc):
            raise HTTPException(status_code=409, detail="Cannot book a past event")

        try:
            reserved_event_id = EventRepository.reserve_seats(
                db, event_id, tickets
            )

            if reserved_event_id is None:
                raise HTTPException(
                    status_code=409,
                    detail="Not enough seats available"
                )

            booking = Booking(
                user_id=user_id,
                event_id=event_id,
                tickets=tickets,
                unit_price=event.ticket_price,
                total_price=event.ticket_price * tickets,
                status="CONFIRMED",
            )

            created_booking = BookingRepository.create(db, booking)

            db.commit()
            db.refresh(created_booking)

            return created_booking

        except Exception:
            db.rollback()
            raise


    @staticmethod
    def get_my_bookings(db: Session, user_id):
        return BookingRepository.get_by_user_id(db, user_id)


    @staticmethod
    def cancel_booking(db: Session, booking_id, user_id):
        booking = BookingRepository.get_by_id(db, booking_id)

        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found")

        if booking.user_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="You cannot cancel another user's booking"
            )

        if booking.status == "CANCELLED":
            raise HTTPException(
                status_code=422,
                detail="Booking is already cancelled"
            )

        event = EventRepository.get_by_id(db, booking.event_id)

        if event.starts_at <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=422,
                detail="Cannot cancel booking after event starts"
            )

        try:
            event_id = BookingRepository.cancel_booking(
                db, booking_id, user_id
            )

            if event_id is None:
                raise HTTPException(
                    status_code=422,
                    detail="Booking is already cancelled"
                )

            EventRepository.restore_seats(
                db, event_id, booking.tickets
            )

            db.commit()
            db.refresh(booking)

            return booking

        except Exception:
            db.rollback()
            raise