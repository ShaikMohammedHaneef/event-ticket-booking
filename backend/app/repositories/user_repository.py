from sqlalchemy import select
from sqlalchemy.orm import Session
import uuid

from app.models.user import User


class UserRepository:

    @staticmethod
    def get_by_email(db: Session, email: str):
        statement = select(User).where(User.email == email)
        return db.scalar(statement)

    @staticmethod
    def create(db: Session, user: User):
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def get_by_id(db: Session, user_id: str):
        statement = select(User).where(User.id == uuid.UUID(user_id))
        return db.scalar(statement)