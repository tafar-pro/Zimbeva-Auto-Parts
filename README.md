
# Zimbeva Auto Parts

A modern auto parts e-commerce platform designed to make it easier for customers to browse and purchase automotive spare parts.

## Technology Stack

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- Python
- FastAPI
- REST API

### Database and Services
- Supabase PostgreSQL
- Supabase Authentication
- Supabase Storage

## Main Features

- Product catalogue
- Product categories
- Product search and filtering
- Administrator authentication
- Product management
- Product image uploads
- Inventory and stock management
- USD currency support

## Project Structure

```text
zimbeva-auto-parts/
│
├── backend/
│   ├── app/
│   │   ├── database/
│   │   ├── dependencies/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── admin-login.html
│   └── admin-dashboard.html
│
├── .gitignore
└── README.md
```

## Running the Backend

Navigate to the backend directory:

```powershell
cd backend
```

Activate the virtual environment:

```powershell
.\venv\Scripts\Activate.ps1
```

Start the FastAPI server:

```powershell
python -m uvicorn app.main:app --reload
```

API documentation:

http://127.0.0.1:8000/docs

## Frontend

Open the frontend folder in VS Code and launch `index.html` using Live Server.

## Configuration

Create a `.env` file in the backend directory containing your private Supabase configuration.

Never commit secret keys, passwords or access tokens to GitHub.
