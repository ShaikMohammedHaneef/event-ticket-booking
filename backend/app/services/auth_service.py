from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.core.security import verify_password, create_access_token, hash_password 
from app.services.schemas.auth_schema import RegisterRequest, LoginRequest


class AuthService:
    @staticmethod
    def register_user(db: Session, user_data: RegisterRequest):

        existing_user = UserRepository.get_by_email(
            db,
            user_data.email
        )

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already registered"
            )

        hashed_password = hash_password(user_data.password)

        new_user = User(
            full_name=user_data.full_name,
            email=user_data.email,
            password_hash=hashed_password,
            role="USER"
        )

        return UserRepository.create(db, new_user)



    @staticmethod
    def login_user(db: Session, credentials: LoginRequest):
        user = UserRepository.get_by_email(db, credentials.email)

        if not user or not verify_password(
            credentials.password,
            user.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"}
            )

        access_token = create_access_token(
            data={"sub": str(user.id)}
        )

        return {
            "access_token": access_token,
            "token_type": "bearer"
        }