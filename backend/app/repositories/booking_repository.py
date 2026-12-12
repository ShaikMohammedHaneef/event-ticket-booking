from sqlalchemy import select, update
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.models.booking import Booking


class BookingRepository:

    @staticmethod
    def create(db: Session, booking: Booking):
        db.add(booking)
        db.flush()
        db.refresh(booking)
        return booking

    @staticmethod
    def get_by_user_id(db: Session, user_id):
        statement = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
        )

        return db.scalars(statement).all()


    @staticmethod
    def get_by_id(db: Session, booking_id):
        return db.get(Booking, booking_id)


    @staticmethod
    def cancel_booking(db: Session, booking_id, user_id):
        statement = (
            update(Booking)
            .where(
                Booking.id == booking_id,
                Booking.user_id == user_id,
                Booking.status == "CONFIRMED",
            )
            .values(
                status="CANCELLED",
                cancelled_at=datetime.now(timezone.utc),
            )
            .returning(Booking.event_id)
        )

        return db.execute(statement).scalar_one_or_none()