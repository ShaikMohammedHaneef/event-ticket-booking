# Event Ticket Booking System

A full-stack event ticket booking application built as part of the Incubyte Software Craftsperson Apprentice assessment, following Test-Driven Development (TDD).

## Overview

The Event Ticket Booking System allows users to discover upcoming events, search and filter events, book tickets, and manage their bookings. Administrators can create, update, delete events, and add seats to existing events.

The application uses a React frontend, a Python FastAPI backend, and PostgreSQL for persistent data storage.

## 🚀 Live Demo

- **Frontend:** https://event-ticket-booking-five-beige.vercel.app/
- **Backend API Docs:** https://event-ticket-booking-dvrk.onrender.com/docs

> Note: The backend is hosted on Render's free tier and may take a little time to start when accessed after inactivity.

## Tech Stack

**Frontend**
- React
- JavaScript
- HTML5
- CSS3
- Tailwind CSS
- Axios
- React Router
- Vitest
- React Testing Library

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- PostgreSQL
- JWT Authentication
- Pytest

## Features

### User
- User registration and login.
- Browse upcoming events.
- Search and filter events.
- Book event tickets.
- View personal bookings.
- Cancel eligible bookings.

### Administrator
- Secure administrator access.
- Create, update, and delete events.
- View event information.
- Add seats to existing events.

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── .env.example
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── prompts/
└── README.md
```

## Setup Instructions


### Prerequisites

Make sure the following are installed:

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/ShaikMohammedHaneef/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a Python virtual environment.

**Windows (PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create two PostgreSQL databases:

- `event_booking`
- `event_booking_test`

Create a `.env` file inside the `backend` directory using `.env.example` as a reference.

Configure the environment variables with your local PostgreSQL credentials and a secure JWT secret:

```env
DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5432/event_booking
TEST_DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5432/event_booking_test

SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

EVENT_ADMIN_FULL_NAME=Your Admin Name
EVENT_ADMIN_EMAIL=admin@example.com
EVENT_ADMIN_PASSWORD=your_admin_password
```

**Database Initialization**

The application automatically creates all required database tables when the backend server starts for the first time, using SQLAlchemy's `Base.metadata.create_all()`.

The initial administrator account is also created automatically using the credentials configured in the `.env` file, provided an account with that email does not already exist.

You only need to create the PostgreSQL databases before starting the backend.

Start the backend server:

```bash
uvicorn app.main:app --reload
```

- Backend API: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend: http://localhost:5173

### 4. Running Tests

**Backend tests:**

From the backend directory:

```bash
pytest
```

**Frontend tests:**

From the frontend directory:

```bash
npm run test -- --run
```


## Screenshots

### Home Page
![Home Page](screenshots/home-page.png)

### Registration
![Registration](screenshots/register.png)

### Login
![Login](screenshots/login.png)

### My Bookings
![My Bookings](screenshots/my-bookings.png)

### Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)



## My AI Usage

**Tool Used:** GitHub Copilot

I used GitHub Copilot to generate backend and frontend test cases based on the assessment requirements and test checklist.

I reviewed and understood the generated tests, used them to follow the Red-Green-Refactor TDD cycle, and implemented the application logic myself.

AI helped me improve test coverage, identify edge cases, and verify application behavior. I treated AI as an assistant and reviewed its suggestions rather than blindly accepting them.


## TDD Approach

The application was developed using the Red-Green-Refactor cycle:

1. **Red:** Write a test that describes the expected behavior and verify that it fails.
2. **Green:** Implement the minimum code required to make the test pass.
3. **Refactor:** Improve the implementation while keeping the tests passing.

