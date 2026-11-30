
# EstateFlow AI 🏡

**Smart Real Estate Management CRM**

EstateFlow AI is a modern real estate CRM designed to help property agencies manage properties, customers, leads, deals, appointments, and business performance from one centralized platform.

## ✨ Features

- **Dashboard:** Monitor properties, active leads, ongoing deals, and upcoming visits.
- **Property Management:** Create, update, view, and manage property listings.
- **Lead Management:** Track potential buyers, sellers, and their interest.
- **Contact Management:** Organize customer and client information.
- **Deals Pipeline:** Manage real estate opportunities and deal progress.
- **Appointments:** Schedule and manage property viewings and meetings.
- **Tasks & Follow-ups:** Organize daily activities and follow-up tasks.
- **Analytics & Reports:** Monitor business performance through charts and statistics.
- **Team Management:** Manage agency users and team activities.
- **AI-Ready Architecture:** Designed for future AI-powered real estate assistance and automation.

## 🛠️ Technology Stack

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- TanStack React Query
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Alembic
- PyJWT
- Bcrypt

### Database
- PostgreSQL
- pgAdmin 4

## 📁 Project Structure

```text
EstateFlow-AI/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── main.py
│   │
│   ├── alembic/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── main.jsx
│   │
│   └── package.json
│
└── README.md
```

*Note: The structure above is a simplified overview; actual folders may vary.*

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd EstateFlow-AI
```

### 2. Backend Setup

Open a terminal:

```powershell
cd backend

py -3.13 -m venv venv

.\venv\Scripts\Activate.ps1

python -m pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory.

Configure your PostgreSQL database URL and other required application settings according to your backend configuration.

Example:

```env
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/estateflow
```

Do not commit your actual `.env` file or database credentials to GitHub.

### 4. Database Migration

After configuring PostgreSQL and the environment:

```powershell
alembic upgrade head
```

### 5. Start Backend

```powershell
uvicorn app.main:app --reload --port 8000
```

Backend URL:

http://127.0.0.1:8000

API Documentation:

http://127.0.0.1:8000/docs

### 6. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install

npm run dev
```

Frontend development URL:

http://localhost:5173

## 💰 Currency

The application is designed for the Pakistan real estate market, with PKR (Pakistani Rupee) as its default currency.

## 🎯 Project Objectives

- Simplify real estate agency operations.
- Centralize property and customer information.
- Improve lead and deal tracking.
- Organize appointments and follow-ups.
- Provide useful business performance insights.
- Build a foundation for AI-powered real estate automation.

## 🔮 Future Enhancements

- AI-powered property recommendations.
- Automated lead scoring.
- WhatsApp integration.
- n8n workflow automation.
- Smart customer follow-ups.
- Advanced analytics and reporting.

## 👨‍💻 Developer

**Zaeem Hassan**

BS Computer Science  
University of Sargodha

## 📄 License

This project is developed for educational and portfolio purposes.
