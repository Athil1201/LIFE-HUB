# LIFEHUB - Unified Life Management Platform

## Overview
LifeHub is a comprehensive full-stack web application that serves as a unified daily-life management platform. The system integrates grocery ordering, food delivery, utility bill payments, mobile recharges, smart reminders, and AI-style suggestions into a single centralized dashboard.

## Tech Stack
- **Backend**: Python Flask with SQLAlchemy ORM
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Database**: PostgreSQL
- **Session Management**: Flask-Session with server-side storage

## Project Structure
```
├── app.py                 # Flask application entry point
├── models.py              # SQLAlchemy database models
├── routes/
│   ├── auth.py           # Authentication endpoints
│   ├── reminders.py      # Reminder CRUD endpoints
│   ├── payments.py       # Payment processing endpoints
│   ├── suggestions.py    # Smart suggestions engine
│   └── pages.py          # HTML page routes
├── static/
│   ├── css/styles.css    # Design system and styling
│   └── js/app.js         # Frontend JavaScript logic
├── templates/
│   └── index.html        # Single page application template
```

## Core Features
1. **User Authentication**: Registration, login, logout with Flask sessions
2. **Dashboard**: Quick actions for grocery, food, bills, and mobile services
3. **Reminders**: Full CRUD operations with categories and due dates
4. **Payments**: Mock transaction processing with transaction history
5. **Smart Suggestions**: Python-based pattern analysis for personalized recommendations

## API Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `GET/POST /api/reminders` - List/create reminders
- `GET/PUT/DELETE /api/reminders/<id>` - Read/update/delete reminder
- `POST /api/payments/process` - Process payment
- `GET /api/payments/history` - Transaction history
- `GET /api/payments/stats` - Payment statistics
- `GET /api/suggestions` - Get smart suggestions

## Design System
- **Colors**: Primary #4285F4, Secondary #34A853, Accent #FBBC04
- **Typography**: Inter/Roboto fonts
- **Spacing**: 24px grid, 8px border radius
- **Inspired by**: Google Home and PayTM interfaces

## Running the Application
The application runs on port 5000 with the Flask development server.

## Recent Changes
- December 2024: Initial implementation of all core features
