# 🎯 InterviewIQ — AI-Powered Mock Interview & Student Enhancement Platform

> A production-ready full-stack system that helps students improve interview performance, technical skills, and career readiness using AI-driven evaluation and feedback.

---

## 📋 Table of Contents
- [Architecture Overview](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Docker Deployment](#docker-deployment)
- [Cloud Deployment](#cloud-deployment)
- [API Documentation](#api-docs)
- [AI Models](#ai-models)
- [Testing](#testing)

---

## 🏗️ Architecture Overview <a name="architecture"></a>

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (React.js)                     │
│   Dashboard │ Aptitude │ Coding │ Interview │ Analytics  │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTPS / REST
┌─────────────────────▼───────────────────────────────────┐
│              FastAPI Backend (Python)                    │
│  Auth │ Candidate │ Recruiter │ Admin │ AI Endpoints     │
└──────┬──────────────┬──────────────────┬────────────────┘
       │              │                  │
┌──────▼──────┐ ┌─────▼──────┐  ┌───────▼──────┐
│ PostgreSQL  │ │   Redis     │  │  Celery       │
│ (Primary DB)│ │  (Cache)    │  │  (BG Tasks)   │
└─────────────┘ └────────────┘  └───────────────┘
       │
┌──────▼──────────────────────────────────────────────────┐
│                  AI/ML Layer                             │
│  SBERT (Profile) │ GBC (Aptitude) │ NLP (Interview)     │
│  Code2Vec (Code) │ Meta ML (Final)│ SHAP (Explain)      │
│  Anthropic Claude API (LLM Feedback)                    │
└─────────────────────────────────────────────────────────┘
```

---

## ✨ Features <a name="features"></a>

### 👤 User Roles
| Role | Capabilities |
|------|-------------|
| **Candidate** | Profile, Tests, Coding, Interviews, Scores, Recommendations |
| **Recruiter** | Post Jobs, View Candidates, Filter by Score, Analytics |
| **Admin** | Manage Users, Questions, System Analytics, Settings |

### 🤖 AI Modules
| Module | Model | Purpose |
|--------|-------|---------|
| Profile Analysis | SBERT (all-MiniLM-L6-v2) | Semantic resume matching |
| Aptitude Scoring | GBC (Gradient Boosting) | MCQ difficulty-weighted scoring |
| Code Evaluation | Code2Vec + Sandbox | Logic, structure, correctness |
| Interview Simulation | Claude API (LLM) | Q&A generation + NLP scoring |
| Final Score | Meta ML (XGBoost) | Weighted ensemble score |
| Explainability | SHAP | Feature importance visualization |

---

## 🛠️ Tech Stack <a name="tech-stack"></a>

**Frontend:** React 18, Recharts, Axios, Tailwind CSS  
**Backend:** Python 3.11, FastAPI, JWT, Bcrypt  
**Database:** PostgreSQL 15, Redis 7  
**AI/ML:** sentence-transformers, scikit-learn, shap, Anthropic API  
**Queue:** Celery + Redis  
**DevOps:** Docker, Docker Compose  

---

## 📁 Project Structure <a name="project-structure"></a>

```
interviewiq/
├── frontend/                    # React.js application
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── auth/            # Login, Register
│   │   │   ├── candidate/       # Dashboard, Profile, Tests
│   │   │   ├── recruiter/       # Job posting, Candidate table
│   │   │   ├── admin/           # User management, Analytics
│   │   │   └── shared/          # Cards, Badges, Charts
│   │   ├── pages/               # Route-level pages
│   │   ├── hooks/               # Custom React hooks
│   │   ├── services/            # Axios API calls
│   │   │   ├── auth.service.js
│   │   │   ├── candidate.service.js
│   │   │   └── interview.service.js
│   │   ├── store/               # Zustand state management
│   │   └── App.jsx
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── backend/                     # FastAPI application
│   ├── main.py                  # App entry + all routes
│   ├── auth/
│   │   ├── jwt_handler.py       # JWT creation/verification
│   │   └── password.py          # Bcrypt hashing
│   ├── routes/
│   │   ├── auth.py              # /api/auth/*
│   │   ├── candidate.py         # /api/candidate/*
│   │   ├── recruiter.py         # /api/recruiter/*
│   │   ├── admin.py             # /api/admin/*
│   │   └── ai.py                # /api/ai/*
│   ├── models/                  # SQLAlchemy ORM models
│   │   ├── user.py
│   │   ├── profile.py
│   │   ├── scores.py
│   │   └── jobs.py
│   ├── schemas/                 # Pydantic schemas
│   ├── tasks.py                 # Celery background tasks
│   ├── database.py              # DB connection pool
│   ├── requirements.txt
│   └── Dockerfile
│
├── models/                      # AI/ML module
│   ├── ai_models.py             # SBERT, GBC, NLP, Meta ML
│   ├── train_gbc.py             # GBC training script
│   ├── train_meta.py            # Meta model training
│   └── sample_data/
│       ├── aptitude_dataset.csv
│       └── interview_samples.json
│
├── database/
│   ├── init.sql                 # Schema + seed data
│   └── migrations/              # Alembic migrations
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🚀 Quick Start (Local) <a name="quick-start"></a>

### Prerequisites
- Node.js 18+, Python 3.11+, PostgreSQL 15, Redis

### 1. Clone & Setup

```bash
git clone https://github.com/yourorg/interviewiq
cd interviewiq
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

pip install fastapi uvicorn[standard] pyjwt bcrypt python-multipart \
            sqlalchemy asyncpg psycopg2-binary redis celery \
            httpx python-dotenv

# Optional AI dependencies (requires ~2GB RAM):
pip install sentence-transformers scikit-learn shap numpy pandas

# Run database
psql -U postgres -c "CREATE DATABASE interviewiq"
psql -U postgres -d interviewiq -f ../database/init.sql

# Start API server
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/api/docs

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

App available at: http://localhost:3000

### 4. Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Candidate | student@demo.com | demo123 |
| Recruiter | recruiter@demo.com | demo123 |
| Admin | admin@demo.com | demo123 |

---

## 🐳 Docker Deployment <a name="docker-deployment"></a>

```bash
# Build and start all services
docker-compose up --build -d

# Check logs
docker-compose logs -f backend

# Stop all
docker-compose down

# With volumes (full reset)
docker-compose down -v && docker-compose up --build -d
```

Services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/api/docs
- PostgreSQL: localhost:5432
- Redis: localhost:6379

---

## ☁️ Cloud Deployment <a name="cloud-deployment"></a>

### Option A: Vercel (Frontend) + Render (Backend)

**Frontend on Vercel:**
```bash
cd frontend
npm run build
vercel deploy
# Set env: REACT_APP_API_URL=https://your-backend.onrender.com
```

**Backend on Render:**
1. Connect GitHub repo to Render
2. Create Web Service: `uvicorn main:app --host 0.0.0.0 --port $PORT`
3. Add PostgreSQL instance (Render managed)
4. Set environment variables:
   - `DATABASE_URL` (from Render PostgreSQL)
   - `JWT_SECRET`
   - `ANTHROPIC_API_KEY`

### Option B: AWS

```bash
# ECS Fargate deployment
aws ecr create-repository --repository-name interviewiq-backend
docker build -t interviewiq-backend ./backend
docker tag interviewiq-backend:latest <account>.dkr.ecr.<region>.amazonaws.com/interviewiq-backend:latest
docker push <account>.dkr.ecr.<region>.amazonaws.com/interviewiq-backend:latest

# Create ECS task definition + service
# Use RDS PostgreSQL and ElastiCache Redis
```

### Option C: Railway (Simplest)
```bash
railway login
railway init
railway up
railway add postgresql
railway add redis
```

---

## 📡 API Documentation <a name="api-docs"></a>

Full interactive docs: `http://localhost:8000/api/docs`

### Authentication
```http
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

### Candidate
```http
GET  /api/candidate/profile
PUT  /api/candidate/profile
POST /api/candidate/resume/upload
GET  /api/candidate/dashboard
```

### Aptitude
```http
GET  /api/aptitude/questions
POST /api/aptitude/submit
```

### Coding
```http
GET  /api/coding/problems
POST /api/coding/submit
```

### Interview
```http
POST /api/interview/start
POST /api/interview/message
```

### Scoring
```http
GET  /api/scores/final/{user_id}
```

### Recruiter
```http
GET  /api/recruiter/candidates?min_score=70
POST /api/recruiter/jobs
```

### Admin
```http
GET    /api/admin/users
DELETE /api/admin/users/{id}
GET    /api/admin/analytics
```

---

## 🤖 AI Models <a name="ai-models"></a>

### SBERT Profile Analyzer
```python
from models.ai_models import profile_analyzer
result = profile_analyzer.analyze_profile({
    "skills": ["Python", "React", "SQL"],
    "cgpa": "8.4",
    "bio": "CS student passionate about AI"
})
# Returns: profile_score, role_matches, skill_gaps, embedding
```

### GBC Aptitude Scorer
```python
from models.ai_models import aptitude_scorer
result = aptitude_scorer.predict_score(answers, questions, time_taken=240)
# Returns: score, percentile, grade, accuracy, difficulty_bonus
```

### Meta ML Scoring Engine
```python
from models.ai_models import meta_engine
result = meta_engine.compute_final_score({
    "aptitude": 78, "coding": 65, "interview": 82, "profile": 90
})
# Returns: final_score, shap_values, tier, strengths, improvements
```

---

## 🧪 Testing <a name="testing"></a>

```bash
cd backend
pip install pytest httpx

# Run all tests
pytest tests/ -v

# Test specific module
pytest tests/test_auth.py -v
pytest tests/test_aptitude.py -v
pytest tests/test_ai_models.py -v

# API integration tests
pytest tests/test_api.py -v --tb=short
```

### Sample Test
```python
def test_aptitude_scorer():
    from models.ai_models import aptitude_scorer
    questions = [{"id":1,"ans":1,"diff":"easy"}]
    result = aptitude_scorer.predict_score({"1":1}, questions, time_taken=120)
    assert result["score"] > 0
    assert "percentile" in result
```

---

## 🔒 Environment Variables

```env
# Backend
DATABASE_URL=postgresql://user:pass@localhost:5432/interviewiq
JWT_SECRET=your-very-secret-key-min-32-chars
ANTHROPIC_API_KEY=sk-ant-...
REDIS_URL=redis://localhost:6379
ALLOWED_ORIGINS=http://localhost:3000

# Frontend
REACT_APP_API_URL=http://localhost:8000
REACT_APP_ENV=development
```

---

## 📊 System Scalability

- **Horizontal scaling**: Stateless FastAPI + JWT → multiple instances behind load balancer
- **Caching**: Redis for question banks, leaderboards, session state
- **Async jobs**: Celery workers for AI model inference (heavy computation)
- **DB indexing**: Optimized indexes on user_id, score, status columns
- **CDN**: Static assets on CloudFront / Cloudflare

---

*Built with ❤️ using FastAPI, React, and Anthropic Claude AI*
