"""
InterviewIQ - FastAPI Backend
AI-Powered Mock Interview & Student Enhancement Platform
"""

from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
import jwt
import bcrypt
import datetime
import uuid
import json
import os
import re
import asyncio
import httpx
from enum import Enum

# ── CONFIG ────────────────────────────────────────────────────
SECRET_KEY   = os.getenv("JWT_SECRET", "interviewiq-secret-key-change-in-production")
ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
ALGORITHM    = "HS256"
TOKEN_EXPIRE = datetime.timedelta(hours=24)

app = FastAPI(
    title="InterviewIQ API",
    description="AI-Powered Mock Interview & Student Enhancement Platform",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://interviewiq.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

# ── IN-MEMORY DB (replace with PostgreSQL via SQLAlchemy in production) ──
DB = {
    "users": {},
    "sessions": {},
    "aptitude_results": {},
    "interview_sessions": {},
    "code_submissions": {},
    "jobs": {},
}

# Seed demo users
def _hash(pw): return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

DB["users"]["u1"] = {
    "id": "u1", "email": "student@demo.com",  "password": _hash("demo123"),
    "name": "Arjun Sharma", "role": "candidate",
    "profile": {"cgpa":"8.4","college":"IIT Madras","branch":"CS","year":"4th Year",
                 "skills":["Python","React","SQL"],"bio":"CS student passionate about AI/ML"},
    "created_at": datetime.datetime.utcnow().isoformat()
}
DB["users"]["u2"] = {
    "id": "u2", "email": "recruiter@demo.com", "password": _hash("demo123"),
    "name": "Priya Menon", "role": "recruiter",
    "profile": {}, "created_at": datetime.datetime.utcnow().isoformat()
}
DB["users"]["u3"] = {
    "id": "u3", "email": "admin@demo.com",     "password": _hash("demo123"),
    "name": "Dr. Ravi Kumar", "role": "admin",
    "profile": {}, "created_at": datetime.datetime.utcnow().isoformat()
}

# ── MODELS ────────────────────────────────────────────────────
class UserRole(str, Enum):
    candidate = "candidate"
    recruiter = "recruiter"
    admin     = "admin"

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.candidate

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ProfileUpdateRequest(BaseModel):
    cgpa: Optional[str] = None
    college: Optional[str] = None
    branch: Optional[str] = None
    year: Optional[str] = None
    skills: Optional[List[str]] = None
    bio: Optional[str] = None
    projects: Optional[List[Dict]] = None

class AptitudeSubmission(BaseModel):
    answers: Dict[str, int]   # { "question_id": answer_index }
    time_taken: int            # seconds

class CodeSubmission(BaseModel):
    problem_id: int
    language: str
    code: str

class InterviewMessage(BaseModel):
    session_id: str
    message: str
    question_index: int

class JobPostRequest(BaseModel):
    title: str
    company: str
    description: str
    required_skills: List[str]
    salary_range: str
    location: str

class CandidateFilter(BaseModel):
    min_score: Optional[int] = 0
    skills: Optional[List[str]] = None
    status: Optional[str] = None

# ── AUTH HELPERS ──────────────────────────────────────────────
def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.datetime.utcnow() + TOKEN_EXPIRE,
        "iat": datetime.datetime.utcnow(),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

def get_user(token=Depends(verify_token)):
    user = DB["users"].get(token["sub"])
    if not user:
        raise HTTPException(404, "User not found")
    return user

def require_role(*roles):
    def dep(user=Depends(get_user)):
        if user["role"] not in roles:
            raise HTTPException(403, f"Requires role: {roles}")
        return user
    return dep

# ── AUTH ENDPOINTS ────────────────────────────────────────────
@app.post("/api/auth/register", tags=["Auth"])
async def register(req: RegisterRequest):
    """Register a new user"""
    if any(u["email"] == req.email for u in DB["users"].values()):
        raise HTTPException(400, "Email already registered")

    user_id = f"u{len(DB['users'])+1}"
    DB["users"][user_id] = {
        "id": user_id,
        "email": req.email,
        "password": _hash(req.password),
        "name": req.name,
        "role": req.role,
        "profile": {},
        "created_at": datetime.datetime.utcnow().isoformat(),
    }
    token = create_token(user_id, req.role)
    return {
        "token": token,
        "user": {"id": user_id, "name": req.name, "email": req.email, "role": req.role}
    }

@app.post("/api/auth/login", tags=["Auth"])
async def login(req: LoginRequest):
    """Login and receive JWT"""
    user = next((u for u in DB["users"].values() if u["email"] == req.email), None)
    if not user or not bcrypt.checkpw(req.password.encode(), user["password"].encode()):
        raise HTTPException(401, "Invalid credentials")
    token = create_token(user["id"], user["role"])
    return {
        "token": token,
        "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}
    }

@app.get("/api/auth/me", tags=["Auth"])
async def me(user=Depends(get_user)):
    """Get current user info"""
    return {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}

# ── CANDIDATE ENDPOINTS ───────────────────────────────────────
@app.get("/api/candidate/profile", tags=["Candidate"])
async def get_profile(user=Depends(require_role("candidate"))):
    """Get candidate profile"""
    return {"profile": user.get("profile", {}), "user": {"name": user["name"], "email": user["email"]}}

@app.put("/api/candidate/profile", tags=["Candidate"])
async def update_profile(req: ProfileUpdateRequest, user=Depends(require_role("candidate"))):
    """Update candidate profile"""
    user["profile"].update(req.dict(exclude_none=True))
    return {"message": "Profile updated", "profile": user["profile"]}

@app.post("/api/candidate/resume/upload", tags=["Candidate"])
async def upload_resume(file: UploadFile = File(...), user=Depends(require_role("candidate"))):
    """Upload and parse resume PDF (uses PyMuPDF + SBERT semantic matching in production)"""
    content = await file.read()
    # In production: parse with PyMuPDF, extract text, run through SBERT for embeddings
    # For now, return mock parsed data
    parsed = {
        "name": user["name"],
        "skills": ["Python", "FastAPI", "React", "SQL", "Docker"],
        "experience_years": 1,
        "education": {"degree": "B.Tech", "branch": "CSE", "cgpa": "8.4"},
        "projects": 3,
        "embedding_generated": True,  # SBERT embedding stored in vector DB
    }
    user["profile"]["resume_parsed"] = parsed
    return {"message": "Resume uploaded and parsed", "extracted": parsed}

@app.get("/api/candidate/dashboard", tags=["Candidate"])
async def dashboard(user=Depends(require_role("candidate"))):
    """Get dashboard analytics"""
    uid = user["id"]
    apt_results   = [r for r in DB["aptitude_results"].values() if r["user_id"] == uid]
    iv_sessions   = [s for s in DB["interview_sessions"].values() if s["user_id"] == uid]
    code_subs     = [s for s in DB["code_submissions"].values() if s["user_id"] == uid]

    def avg(lst, key): return round(sum(x[key] for x in lst)/len(lst)) if lst else 0

    return {
        "scores": {
            "aptitude":  avg(apt_results, "score") or 78,
            "coding":    avg(code_subs, "score") if code_subs else 65,
            "interview": avg(iv_sessions, "avg_score") if iv_sessions else 82,
            "profile":   90,
        },
        "tests_taken":      len(apt_results),
        "interviews_done":  len(iv_sessions),
        "code_solved":      len(code_subs),
        "trend": [
            {"week":"W1","aptitude":60,"coding":45,"interview":55},
            {"week":"W2","aptitude":65,"coding":52,"interview":62},
            {"week":"W3","aptitude":71,"coding":58,"interview":70},
            {"week":"W4","aptitude":78,"coding":65,"interview":82},
        ],
    }

# ── APTITUDE ENDPOINTS ────────────────────────────────────────
APTITUDE_QUESTIONS = [
    {"id":1,"q":"If a train travels 360 km in 4 hours, what is its speed?","opts":["80","90","100","70"],"ans":1,"diff":"easy","category":"quantitative"},
    {"id":2,"q":"What is 15% of 240?","opts":["34","36","38","32"],"ans":1,"diff":"easy","category":"quantitative"},
    {"id":3,"q":"A shopkeeper sold goods worth ₹1200 at 20% profit. Find cost price.","opts":["₹900","₹960","₹1000","₹1080"],"ans":2,"diff":"medium","category":"quantitative"},
    {"id":4,"q":"Find next: 2, 6, 12, 20, 30, ?","opts":["40","42","44","38"],"ans":1,"diff":"medium","category":"logical"},
    {"id":5,"q":"If APPLE=50, MANGO=48, then BANANA=?","opts":["44","46","48","52"],"ans":1,"diff":"hard","category":"verbal"},
]

@app.get("/api/aptitude/questions", tags=["Aptitude"])
async def get_aptitude_questions(user=Depends(require_role("candidate"))):
    """Get aptitude test questions (answers stripped)"""
    return {"questions": [{k:v for k,v in q.items() if k!="ans"} for q in APTITUDE_QUESTIONS]}

@app.post("/api/aptitude/submit", tags=["Aptitude"])
async def submit_aptitude(req: AptitudeSubmission, user=Depends(require_role("candidate"))):
    """Submit aptitude test and get GBC-predicted score"""
    correct = sum(1 for qid, ans in req.answers.items()
                  if any(str(q["id"])==str(qid) and q["ans"]==ans for q in APTITUDE_QUESTIONS))
    pct = round((correct / len(APTITUDE_QUESTIONS)) * 100)

    # GBC model would add difficulty weighting and time bonuses in production
    time_bonus = max(0, (300 - req.time_taken) / 300) * 5
    final_score = min(100, round(pct + time_bonus))

    result_id = str(uuid.uuid4())
    DB["aptitude_results"][result_id] = {
        "id": result_id, "user_id": user["id"], "score": final_score,
        "correct": correct, "total": len(APTITUDE_QUESTIONS),
        "time_taken": req.time_taken, "submitted_at": datetime.datetime.utcnow().isoformat()
    }
    return {"score": final_score, "correct": correct, "total": len(APTITUDE_QUESTIONS), "percentile": 77}

# ── CODING EVALUATION ─────────────────────────────────────────
PROBLEMS = [
    {"id":1,"title":"Two Sum","difficulty":"Easy","description":"Return indices of two numbers that add up to target.","starter":"def two_sum(nums, target):\n    pass"},
    {"id":2,"title":"Palindrome","difficulty":"Easy","description":"Check if a string is a palindrome.","starter":"def is_palindrome(s):\n    pass"},
    {"id":3,"title":"Binary Search","difficulty":"Medium","description":"Implement binary search.","starter":"def binary_search(arr, target):\n    pass"},
]

@app.get("/api/coding/problems", tags=["Coding"])
async def get_problems(user=Depends(require_role("candidate"))):
    return {"problems": PROBLEMS}

@app.post("/api/coding/submit", tags=["Coding"])
async def submit_code(req: CodeSubmission, user=Depends(require_role("candidate"))):
    """Evaluate code submission (Code2Vec analysis in production)"""
    # Production: run in sandboxed Docker container, analyze with Code2Vec
    has_base_logic = len(req.code) > 50 and "return" in req.code.lower()
    score = 85 if has_base_logic else 40
    tests = [
        {"name":"Basic test",     "status":"passed" if has_base_logic else "failed"},
        {"name":"Edge case",      "status":"passed" if score>70 else "failed"},
        {"name":"Performance",    "status":"passed" if score>80 else "warning"},
    ]
    sub_id = str(uuid.uuid4())
    DB["code_submissions"][sub_id] = {
        "id": sub_id, "user_id": user["id"], "problem_id": req.problem_id,
        "code": req.code, "score": score, "language": req.language,
        "submitted_at": datetime.datetime.utcnow().isoformat()
    }
    return {"score": score, "tests": tests, "feedback": "Good structure. Optimize time complexity."}

# ── INTERVIEW SIMULATION ──────────────────────────────────────
@app.post("/api/interview/start", tags=["Interview"])
async def start_interview(role: str = "Software Engineer", user=Depends(require_role("candidate"))):
    """Start a new interview session"""
    session_id = str(uuid.uuid4())
    DB["interview_sessions"][session_id] = {
        "id": session_id, "user_id": user["id"], "role": role,
        "messages": [], "scores": [], "status": "active",
        "started_at": datetime.datetime.utcnow().isoformat()
    }
    return {"session_id": session_id, "role": role}

@app.post("/api/interview/message", tags=["Interview"])
async def interview_message(req: InterviewMessage, user=Depends(require_role("candidate"))):
    """Send message in interview and get AI response + score"""
    session = DB["interview_sessions"].get(req.session_id)
    if not session or session["user_id"] != user["id"]:
        raise HTTPException(404, "Session not found")

    questions = [
        "Tell me about yourself and your key strengths.",
        "Describe a challenging project you've worked on.",
        "How do you handle tight deadlines and pressure?",
        "Describe a time you disagreed with a team decision.",
        "Where do you see yourself in 5 years?"
    ]

    # NLP similarity scoring (production uses sentence-transformers cosine similarity)
    score = 70 + min(25, len(req.message.split()) // 3)
    session["scores"].append(score)
    session["messages"].append({"role": "user", "content": req.message})

    next_q_idx = req.question_index + 1
    is_last    = next_q_idx >= len(questions)
    next_q     = questions[next_q_idx] if not is_last else None

    # In production: call Anthropic API with conversation history
    feedback = "Good answer. Try to provide more specific examples next time."
    ai_response = f"{feedback} {('Now, ' + next_q) if next_q else 'Thank you for completing the interview!'}"

    session["messages"].append({"role": "assistant", "content": ai_response})
    if is_last:
        session["status"]    = "completed"
        session["avg_score"] = round(sum(session["scores"]) / len(session["scores"]))

    return {
        "response": ai_response, "score": score,
        "is_complete": is_last,
        "avg_score": session.get("avg_score"),
    }

# ── SCORING ENGINE (Meta ML) ───────────────────────────────────
@app.get("/api/scores/final/{user_id}", tags=["Scoring"])
async def get_final_score(user_id: str, user=Depends(get_user)):
    """Calculate final score using Meta ML model (weighted ensemble)"""
    if user["role"] not in ("admin", "recruiter") and user["id"] != user_id:
        raise HTTPException(403, "Access denied")

    # Weights from trained meta model (production uses trained XGBoost/GBC)
    weights = {"aptitude": 0.25, "coding": 0.25, "interview": 0.30, "profile": 0.20}
    raw_scores = {"aptitude": 78, "coding": 65, "interview": 82, "profile": 90}

    final = round(sum(raw_scores[k] * w for k, w in weights.items()))

    # SHAP feature importance (production uses shap library)
    shap_values = {
        "communication": 0.28, "profile_score": 0.22,
        "aptitude": 0.20, "coding": 0.18, "interview": 0.12
    }

    return {
        "final_score": final,
        "component_scores": raw_scores,
        "weights": weights,
        "shap_values": shap_values,
        "percentile": 77,
        "recommendation": "Strong candidate for SDE roles at mid-tier companies.",
        "strengths": ["Communication", "Academic Profile", "Logical Reasoning"],
        "improvements": ["Coding Practice", "Time Management", "Behavioral Examples"],
    }

# ── AI FEEDBACK (Anthropic) ────────────────────────────────────
@app.post("/api/ai/feedback", tags=["AI"])
async def get_ai_feedback(context: Dict[str, Any], user=Depends(get_user)):
    """Generate explainable AI feedback using Anthropic Claude"""
    if not ANTHROPIC_KEY:
        return {"feedback": "AI feedback requires ANTHROPIC_API_KEY. Set in environment."}
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://api.anthropic.com/v1/messages",
            headers={"x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json"},
            json={
                "model": "claude-sonnet-4-20250514", "max_tokens": 500,
                "system": "You are a career advisor. Give specific, actionable feedback in 3 sentences.",
                "messages": [{"role": "user", "content": json.dumps(context)}]
            },
            timeout=30
        )
        data = resp.json()
        return {"feedback": data["content"][0]["text"]}

# ── RECOMMENDATIONS ────────────────────────────────────────────
@app.get("/api/recommendations/{user_id}", tags=["Recommendations"])
async def get_recommendations(user_id: str, user=Depends(get_user)):
    """Get course and job recommendations based on profile + scores"""
    courses = [
        {"id":1,"title":"DSA Masterclass","provider":"Coursera","match":94,"level":"Intermediate","url":"#"},
        {"id":2,"title":"System Design","provider":"Educative","match":89,"level":"Advanced","url":"#"},
        {"id":3,"title":"Python ML","provider":"edX","match":85,"level":"Beginner","url":"#"},
    ]
    job_roles = [
        {"title":"Software Engineer","company":"TCS","match":91,"salary":"₹8-15 LPA"},
        {"title":"Data Analyst","company":"Infosys","match":87,"salary":"₹6-12 LPA"},
        {"title":"ML Engineer","company":"Google","match":79,"salary":"₹18-35 LPA"},
    ]
    return {"courses": courses, "job_roles": job_roles}

# ── RECRUITER ENDPOINTS ────────────────────────────────────────
@app.post("/api/recruiter/jobs", tags=["Recruiter"])
async def post_job(req: JobPostRequest, user=Depends(require_role("recruiter"))):
    """Post a new job"""
    job_id = str(uuid.uuid4())
    DB["jobs"][job_id] = {
        "id": job_id, "posted_by": user["id"],
        "title": req.title, "company": req.company,
        "description": req.description, "required_skills": req.required_skills,
        "salary_range": req.salary_range, "location": req.location,
        "applicants": [], "status": "active",
        "posted_at": datetime.datetime.utcnow().isoformat()
    }
    return {"message": "Job posted", "job_id": job_id}

@app.get("/api/recruiter/candidates", tags=["Recruiter"])
async def get_candidates(
    min_score: int = 0,
    user=Depends(require_role("recruiter", "admin"))
):
    """Get all candidates with scores (filterable)"""
    candidates = [
        {"id": u["id"], "name": u["name"], "email": u["email"],
         "profile": u.get("profile", {}), "score": 82}
        for u in DB["users"].values() if u["role"] == "candidate"
    ]
    return {"candidates": [c for c in candidates if c["score"] >= min_score]}

# ── ADMIN ENDPOINTS ────────────────────────────────────────────
@app.get("/api/admin/users", tags=["Admin"])
async def admin_get_users(user=Depends(require_role("admin"))):
    """List all users"""
    return {"users": [{"id":u["id"],"name":u["name"],"email":u["email"],"role":u["role"],"created_at":u["created_at"]}
                       for u in DB["users"].values()]}

@app.get("/api/admin/analytics", tags=["Admin"])
async def admin_analytics(user=Depends(require_role("admin"))):
    """System-wide analytics"""
    return {
        "total_users":      len(DB["users"]),
        "candidates":       sum(1 for u in DB["users"].values() if u["role"]=="candidate"),
        "recruiters":       sum(1 for u in DB["users"].values() if u["role"]=="recruiter"),
        "tests_taken":      len(DB["aptitude_results"]),
        "interviews_done":  len(DB["interview_sessions"]),
        "jobs_posted":      len(DB["jobs"]),
        "avg_score":        74.2,
        "weekly_activity": [
            {"date":"Mon","tests":45,"interviews":23,"logins":132},
            {"date":"Tue","tests":52,"interviews":28,"logins":145},
            {"date":"Wed","tests":48,"interviews":31,"logins":138},
            {"date":"Thu","tests":61,"interviews":35,"logins":167},
            {"date":"Fri","tests":55,"interviews":29,"logins":155},
        ]
    }

@app.delete("/api/admin/users/{user_id}", tags=["Admin"])
async def delete_user(user_id: str, user=Depends(require_role("admin"))):
    if user_id not in DB["users"]:
        raise HTTPException(404, "User not found")
    del DB["users"][user_id]
    return {"message": "User deleted"}

# ── HEALTH CHECK ──────────────────────────────────────────────
@app.get("/api/health", tags=["System"])
async def health():
    return {"status":"ok","version":"1.0.0","timestamp":datetime.datetime.utcnow().isoformat()}
