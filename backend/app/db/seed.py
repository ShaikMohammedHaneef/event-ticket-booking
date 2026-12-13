from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.user import User
from app.repositories.user_repository import UserRepository


def seed_admin(db: Session):
    existing_admin = UserRepository.get_by_email(
        db,
        settings.EVENT_ADMIN_EMAIL
    )

    if existing_admin:
        existing_admin.password_hash = hash_password(
            settings.EVENT_ADMIN_PASSWORD
        )
        db.commit()
        print("Admin password updated successfully.")
        return

    admin = User(
        full_name=settings.EVENT_ADMIN_FULL_NAME,
        email=settings.EVENT_ADMIN_EMAIL,
        password_hash=hash_password(settings.EVENT_ADMIN_PASSWORD),
        role="ADMIN"
    )

    UserRepository.create(db, admin)
    print("Initial admin account created successfully.")