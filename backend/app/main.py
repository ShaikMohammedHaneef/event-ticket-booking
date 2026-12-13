import app.models
from app.db.database import Base, engine, SessionLocal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers.auth_router import auth_router
from app.routers.user_router import user_router
from app.routers.admin_router import admin_router
from app.routers.event_router import event_router
from app.routers.booking_router import booking_router
from app.db.seed import seed_admin



app = FastAPI(
    title="Event Ticket Booking API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "https://event-ticket-booking-five-beige.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "ok"}

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(admin_router)
app.include_router(event_router)
app.include_router(booking_router)


@app.on_event("startup")
def initialize_database():
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        seed_admin(db)
    finally:
        db.close()