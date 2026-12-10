# Zimbeva Auto Parts

A modern auto parts e-commerce platform built with HTML, CSS, vanilla JavaScript, Python, FastAPI and Supabase PostgreSQL, Authentication and Storage.

## Running the backend

From the project root, activate the existing virtual environment and start FastAPI from `backend` so the backend `.env` is loaded:

```powershell
.\venv\Scripts\Activate.ps1
cd backend
python -m uvicorn app.main:app --reload
```

API documentation is available at <http://127.0.0.1:8000/docs>.

## Frontend

Serve the `frontend` directory with VS Code Live Server (typically <http://127.0.0.1:5500>). Set `API_BASE_URL` in `frontend/js/config.js` to the backend URL when deploying.

## Configuration

Copy `backend/.env.example` to `backend/.env` and enter the Supabase project URL, publishable key and secret key. Set `FRONTEND_URL` to the exact origin serving the frontend. Never commit actual secret keys, passwords or access tokens.

## Project structure

```text
backend/   FastAPI app, routes, schemas and Supabase configuration
frontend/  HTML pages, CSS and vanilla JavaScript
```
