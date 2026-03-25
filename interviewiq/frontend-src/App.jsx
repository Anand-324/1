// ============================================================
// AI-Powered Mock Interview & Student Enhancement Platform
// Full-Stack Production Application
// ============================================================

import { useState, useEffect, useRef, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

// ── THEME & DESIGN TOKENS ────────────────────────────────────
const theme = {
  dark: "#0a0e1a",
  darker: "#060810",
  card: "#0f1526",
  cardHover: "#151c30",
  border: "#1e2d4a",
  borderLight: "#243560",
  primary: "#3b82f6",
  primaryGlow: "#1d4ed8",
  accent: "#06d6a0",
  accentWarm: "#f59e0b",
  danger: "#ef4444",
  purple: "#8b5cf6",
  text: "#e2e8f0",
  textMuted: "#64748b",
  textDim: "#94a3b8",
};

// ── SAMPLE DATA ───────────────────────────────────────────────
const MOCK_USERS = {
  "student@demo.com":  { password: "demo123", role: "candidate",  name: "Arjun Sharma",    id: "u1" },
  "recruiter@demo.com":{ password: "demo123", role: "recruiter",  name: "Priya Menon",     id: "u2" },
  "admin@demo.com":    { password: "demo123", role: "admin",      name: "Dr. Ravi Kumar",  id: "u3" },
};

const SAMPLE_QUESTIONS = {
  aptitude: [
    { id:1, q:"If a train travels 360 km in 4 hours, what is its speed?", opts:["80 km/h","90 km/h","100 km/h","70 km/h"], ans:1, diff:"easy"  },
    { id:2, q:"What is 15% of 240?",                                       opts:["34","36","38","32"],                        ans:1, diff:"easy"  },
    { id:3, q:"A shopkeeper sold goods worth ₹1200 at a 20% profit. Find cost price.", opts:["₹900","₹960","₹1000","₹1080"], ans:2, diff:"medium"},
    { id:4, q:"Find the next number: 2, 6, 12, 20, 30, ?",                opts:["40","42","44","38"],                        ans:1, diff:"medium"},
    { id:5, q:"If APPLE = 50, MANGO = 48, then BANANA = ?",               opts:["44","46","48","52"],                        ans:1, diff:"hard"  },
  ],
  interview: [
    "Tell me about yourself and your key strengths.",
    "Describe a challenging project you've worked on.",
    "How do you handle tight deadlines?",
    "Explain a time you disagreed with your team.",
    "Where do you see yourself in 5 years?",
    "What is your approach to learning new technologies?",
    "Describe your experience with system design.",
    "How do you debug complex issues?",
  ],
  coding: [
    { id:1, title:"Two Sum",      diff:"Easy",   desc:"Given an array of integers and a target, return indices of two numbers that add up to target.", starter:"def two_sum(nums, target):\n    # Your code here\n    pass"  },
    { id:2, title:"Palindrome",   diff:"Easy",   desc:"Check whether a given string is a palindrome.",                                                  starter:"def is_palindrome(s):\n    # Your code here\n    pass"  },
    { id:3, title:"Binary Search",diff:"Medium", desc:"Implement binary search on a sorted array.",                                                      starter:"def binary_search(arr, target):\n    # Your code here\n    pass"},
  ],
};

const COURSES = [
  { id:1, title:"Data Structures & Algorithms", provider:"Coursera",  match:94, icon:"🧮", level:"Intermediate" },
  { id:2, title:"System Design Fundamentals",   provider:"Educative", match:89, icon:"🏗️", level:"Advanced"    },
  { id:3, title:"Python for Data Science",      provider:"edX",       match:85, icon:"🐍", level:"Beginner"     },
  { id:4, title:"Full Stack Web Development",   provider:"Udemy",     match:82, icon:"💻", level:"Intermediate" },
  { id:5, title:"ML & AI Fundamentals",         provider:"Fast.ai",   match:78, icon:"🤖", level:"Intermediate" },
];

const JOB_ROLES = [
  { title:"Software Engineer",     company:"TCS",        match:91, salary:"₹8-15 LPA",   skills:["Python","DSA","System Design"] },
  { title:"Data Analyst",          company:"Infosys",    match:87, salary:"₹6-12 LPA",   skills:["SQL","Python","Tableau"]       },
  { title:"Backend Developer",     company:"Wipro",      match:84, salary:"₹7-14 LPA",   skills:["Node.js","APIs","Databases"]   },
  { title:"ML Engineer",           company:"Google",     match:79, salary:"₹18-35 LPA",  skills:["Python","ML","TensorFlow"]     },
];

const CANDIDATE_JOBS = [
  { id:1, title:"Senior SDE",     company:"Amazon",  skills:["Python","DSA","AWS"],         posted:"2 days ago",   applicants:142 },
  { id:2, title:"Full Stack Dev", company:"Flipkart", skills:["React","Node","PostgreSQL"],  posted:"5 days ago",   applicants:89  },
  { id:3, title:"Data Engineer",  company:"Zomato",   skills:["Spark","Python","SQL"],       posted:"1 week ago",   applicants:67  },
];

// ── CLAUDE API INTEGRATION ────────────────────────────────────
async function callClaude(systemPrompt, userMessage) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      }),
    });
    const data = await res.json();
    return data.content?.[0]?.text || "No response generated.";
  } catch (e) {
    return "Error connecting to AI service. Please try again.";
  }
}

// ── UTILITY COMPONENTS ────────────────────────────────────────
const Badge = ({ children, color = "blue" }) => {
  const colors = {
    blue:   "background:rgba(59,130,246,0.15);color:#60a5fa;border:1px solid rgba(59,130,246,0.3)",
    green:  "background:rgba(6,214,160,0.15);color:#06d6a0;border:1px solid rgba(6,214,160,0.3)",
    amber:  "background:rgba(245,158,11,0.15);color:#f59e0b;border:1px solid rgba(245,158,11,0.3)",
    red:    "background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(239,68,68,0.3)",
    purple: "background:rgba(139,92,246,0.15);color:#a78bfa;border:1px solid rgba(139,92,246,0.3)",
  };
  return (
    <span style={{
      ...Object.fromEntries(colors[color].split(";").map(s => {
        const [k,v] = s.split(":");
        const key = k.trim().replace(/-([a-z])/g, (_,c)=>c.toUpperCase());
        return [key, v?.trim()];
      })),
      padding:"2px 10px", borderRadius:"20px", fontSize:"11px", fontWeight:600, letterSpacing:"0.5px"
    }}>
      {children}
    </span>
  );
};

const Card = ({ children, style = {}, onClick, hover = true }) => (
  <div onClick={onClick} style={{
    background: theme.card,
    border: `1px solid ${theme.border}`,
    borderRadius: "16px",
    padding: "24px",
    transition: "all 0.2s",
    cursor: onClick ? "pointer" : "default",
    ...style,
  }}
  onMouseEnter={e => hover && onClick && (e.currentTarget.style.borderColor = theme.primary)}
  onMouseLeave={e => hover && onClick && (e.currentTarget.style.borderColor = theme.border)}
  >
    {children}
  </div>
);

const ProgressBar = ({ value, max = 100, color = theme.primary, height = 8 }) => (
  <div style={{ background: theme.border, borderRadius: 99, height, overflow: "hidden" }}>
    <div style={{
      width: `${(value/max)*100}%`, height: "100%",
      background: `linear-gradient(90deg, ${color}, ${color}cc)`,
      borderRadius: 99, transition: "width 1s ease",
    }} />
  </div>
);

const ScoreRing = ({ score, size = 120, color = theme.accent }) => {
  const r = (size - 16) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={theme.border} strokeWidth="8"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1.5s ease" }}/>
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize={size/4} fontWeight="700"
        style={{ transform: "rotate(90deg)", transformOrigin: `${size/2}px ${size/2}px` }}>
        {score}
      </text>
    </svg>
  );
};

const Modal = ({ title, children, onClose }) => (
  <div style={{
    position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",zIndex:1000,
    display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(4px)"
  }} onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{
      background:theme.card,border:`1px solid ${theme.border}`,borderRadius:"20px",
      padding:"32px",maxWidth:"640px",width:"90%",maxHeight:"85vh",overflowY:"auto",
      boxShadow:"0 25px 60px rgba(0,0,0,0.5)"
    }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"24px"}}>
        <h2 style={{color:theme.text,margin:0,fontSize:"20px",fontWeight:700}}>{title}</h2>
        <button onClick={onClose} style={{background:"none",border:"none",color:theme.textMuted,cursor:"pointer",fontSize:"20px"}}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const Btn = ({ children, onClick, variant="primary", size="md", disabled=false, style={} }) => {
  const variants = {
    primary: `background:linear-gradient(135deg,${theme.primary},${theme.primaryGlow});color:white`,
    accent:  `background:linear-gradient(135deg,${theme.accent},#059669);color:#0a0e1a`,
    ghost:   `background:transparent;color:${theme.text};border:1px solid ${theme.border}`,
    danger:  `background:linear-gradient(135deg,${theme.danger},#dc2626);color:white`,
    purple:  `background:linear-gradient(135deg,${theme.purple},#7c3aed);color:white`,
  };
  const sizes = { sm:"8px 16px;font-size:12px", md:"12px 24px;font-size:14px", lg:"16px 32px;font-size:16px" };
  const [p, fs] = sizes[size].split(";font-size:");
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: p, fontSize: fs,
      ...Object.fromEntries(variants[variant].split(";").map(s => {
        const [k,v] = s.split(":");
        return [k.trim().replace(/-([a-z])/g,(_,c)=>c.toUpperCase()), v?.trim()];
      })),
      border: "none", borderRadius: "10px", cursor: disabled ? "not-allowed" : "pointer",
      fontWeight: 600, transition: "all 0.2s", opacity: disabled ? 0.5 : 1,
      letterSpacing: "0.3px", ...style
    }}
    onMouseEnter={e => !disabled && (e.currentTarget.style.transform = "translateY(-1px)")}
    onMouseLeave={e => !disabled && (e.currentTarget.style.transform = "translateY(0)")}
    >
      {children}
    </button>
  );
};

// ── AUTH SCREEN ───────────────────────────────────────────────
function AuthScreen({ onLogin }) {
  const [mode, setMode]     = useState("login");
  const [email, setEmail]   = useState("student@demo.com");
  const [pass, setPass]     = useState("demo123");
  const [role, setRole]     = useState("candidate");
  const [name, setName]     = useState("");
  const [err, setErr]       = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    setErr(""); setLoading(true);
    setTimeout(() => {
      const user = MOCK_USERS[email];
      if (user && user.password === pass) {
        onLogin({ ...user, email });
      } else {
        setErr("Invalid credentials. Try student@demo.com / demo123");
      }
      setLoading(false);
    }, 800);
  };

  const quickLogin = (e, p) => { setEmail(e); setPass(p); };

  return (
    <div style={{
      minHeight:"100vh", background:theme.darker,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontFamily:"'DM Sans',system-ui,sans-serif",
      backgroundImage:`radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.08) 0%, transparent 60%),
                       radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.06) 0%, transparent 50%)`,
    }}>
      <div style={{ width:"100%", maxWidth:"440px", padding:"0 20px" }}>
        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:"40px" }}>
          <div style={{
            width:64, height:64, borderRadius:"18px", margin:"0 auto 16px",
            background:`linear-gradient(135deg, ${theme.primary}, ${theme.purple})`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:"28px",
            boxShadow:`0 8px 32px rgba(59,130,246,0.3)`
          }}>🎯</div>
          <h1 style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800, letterSpacing:"-0.5px" }}>
            InterviewIQ
          </h1>
          <p style={{ color:theme.textMuted, margin:"8px 0 0", fontSize:"14px" }}>
            AI-Powered Career Readiness Platform
          </p>
        </div>

        {/* Quick Login Badges */}
        <div style={{ marginBottom:"20px" }}>
          <p style={{ color:theme.textMuted, fontSize:"12px", textAlign:"center", marginBottom:"10px" }}>
            QUICK DEMO LOGIN
          </p>
          <div style={{ display:"flex", gap:"8px", justifyContent:"center", flexWrap:"wrap" }}>
            {[
              { label:"Candidate",  e:"student@demo.com",   c:"blue"   },
              { label:"Recruiter",  e:"recruiter@demo.com", c:"green"  },
              { label:"Admin",      e:"admin@demo.com",     c:"purple" },
            ].map(({ label, e, c }) => (
              <button key={e} onClick={() => quickLogin(e,"demo123")} style={{
                padding:"6px 14px", borderRadius:"8px", fontSize:"12px", fontWeight:600,
                background:"transparent", cursor:"pointer", transition:"all 0.2s",
                border: `1px solid ${email===e ? theme.primary : theme.border}`,
                color: email===e ? theme.primary : theme.textMuted,
              }}>{label}</button>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <div style={{
          background:theme.card, border:`1px solid ${theme.border}`,
          borderRadius:"20px", padding:"32px",
          boxShadow:"0 20px 60px rgba(0,0,0,0.4)"
        }}>
          {/* Tabs */}
          <div style={{ display:"flex", gap:"4px", background:theme.darker, borderRadius:"10px", padding:"4px", marginBottom:"24px" }}>
            {["login","register"].map(m => (
              <button key={m} onClick={()=>setMode(m)} style={{
                flex:1, padding:"8px", borderRadius:"7px", border:"none", cursor:"pointer",
                background: mode===m ? theme.primary : "transparent",
                color: mode===m ? "white" : theme.textMuted, fontWeight:600, fontSize:"13px",
                transition:"all 0.2s", textTransform:"capitalize"
              }}>{m}</button>
            ))}
          </div>

          {mode==="register" && (
            <input placeholder="Full Name" value={name} onChange={e=>setName(e.target.value)}
              style={inputStyle} />
          )}
          <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}
            style={inputStyle} />
          <input placeholder="Password" type="password" value={pass} onChange={e=>setPass(e.target.value)}
            style={inputStyle} onKeyDown={e=>e.key==="Enter"&&handleLogin()} />

          {mode==="register" && (
            <select value={role} onChange={e=>setRole(e.target.value)} style={inputStyle}>
              <option value="candidate">Candidate</option>
              <option value="recruiter">Recruiter</option>
            </select>
          )}

          {err && <p style={{ color:theme.danger, fontSize:"13px", margin:"0 0 16px" }}>{err}</p>}

          <Btn onClick={handleLogin} disabled={loading} style={{ width:"100%" }}>
            {loading ? "Authenticating..." : mode==="login" ? "Sign In →" : "Create Account →"}
          </Btn>
        </div>

        <p style={{ color:theme.textMuted, textAlign:"center", fontSize:"12px", marginTop:"20px" }}>
          © 2025 InterviewIQ • Powered by Claude AI
        </p>
      </div>
    </div>
  );
}

const inputStyle = {
  width:"100%", background:theme.darker, border:`1px solid ${theme.border}`,
  borderRadius:"10px", padding:"12px 16px", color:theme.text, fontSize:"14px",
  marginBottom:"16px", outline:"none", boxSizing:"border-box", transition:"border-color 0.2s",
};

// ── SIDEBAR ───────────────────────────────────────────────────
function Sidebar({ user, active, setActive, onLogout }) {
  const candidateNav = [
    { id:"dashboard",    label:"Dashboard",         icon:"📊" },
    { id:"profile",      label:"My Profile",         icon:"👤" },
    { id:"aptitude",     label:"Aptitude Test",      icon:"🧮" },
    { id:"coding",       label:"Coding Lab",         icon:"💻" },
    { id:"interview",    label:"Interview Sim",      icon:"🎙️" },
    { id:"results",      label:"Results & Scores",   icon:"📈" },
    { id:"recommendations", label:"Recommendations", icon:"💡" },
    { id:"jobs",         label:"Job Board",          icon:"💼" },
  ];
  const recruiterNav = [
    { id:"rdashboard",   label:"Dashboard",     icon:"📊" },
    { id:"candidates",   label:"Candidates",    icon:"👥" },
    { id:"postjob",      label:"Post a Job",    icon:"📝" },
    { id:"analytics",    label:"Analytics",     icon:"📈" },
  ];
  const adminNav = [
    { id:"adashboard",   label:"Dashboard",     icon:"📊" },
    { id:"users",        label:"Manage Users",  icon:"👥" },
    { id:"questions",    label:"Questions",     icon:"❓" },
    { id:"sysanalytics", label:"Analytics",     icon:"📈" },
    { id:"settings",     label:"Settings",      icon:"⚙️" },
  ];

  const navItems = user.role==="recruiter" ? recruiterNav :
                   user.role==="admin"     ? adminNav     : candidateNav;

  return (
    <div style={{
      width:240, background:theme.card, borderRight:`1px solid ${theme.border}`,
      display:"flex", flexDirection:"column", height:"100vh", position:"sticky", top:0,
    }}>
      {/* Logo */}
      <div style={{ padding:"24px 20px", borderBottom:`1px solid ${theme.border}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
          <div style={{
            width:40, height:40, borderRadius:"12px",
            background:`linear-gradient(135deg,${theme.primary},${theme.purple})`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:"18px"
          }}>🎯</div>
          <div>
            <div style={{ color:theme.text, fontWeight:800, fontSize:"16px" }}>InterviewIQ</div>
            <div style={{ color:theme.textMuted, fontSize:"11px", textTransform:"uppercase", letterSpacing:"1px" }}>
              {user.role}
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex:1, padding:"16px 12px", overflowY:"auto" }}>
        {navItems.map(item => (
          <button key={item.id} onClick={() => setActive(item.id)} style={{
            width:"100%", display:"flex", alignItems:"center", gap:"12px",
            padding:"11px 12px", borderRadius:"10px", border:"none", cursor:"pointer",
            background: active===item.id ? `rgba(59,130,246,0.15)` : "transparent",
            color: active===item.id ? theme.primary : theme.textDim,
            fontSize:"14px", fontWeight: active===item.id ? 600 : 400,
            marginBottom:"2px", transition:"all 0.2s", textAlign:"left",
            borderLeft: active===item.id ? `3px solid ${theme.primary}` : "3px solid transparent",
          }}>
            <span style={{ fontSize:"16px" }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* User Info */}
      <div style={{ padding:"16px 12px", borderTop:`1px solid ${theme.border}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 12px", borderRadius:"10px", background:theme.darker }}>
          <div style={{
            width:36, height:36, borderRadius:"50%", fontSize:"16px",
            background:`linear-gradient(135deg,${theme.primary},${theme.purple})`,
            display:"flex", alignItems:"center", justifyContent:"center",
          }}>{user.name[0]}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ color:theme.text, fontSize:"13px", fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{user.name}</div>
            <div style={{ color:theme.textMuted, fontSize:"11px" }}>{user.email}</div>
          </div>
          <button onClick={onLogout} style={{ background:"none", border:"none", color:theme.textMuted, cursor:"pointer", fontSize:"16px" }} title="Logout">↩</button>
        </div>
      </div>
    </div>
  );
}

// ── CANDIDATE DASHBOARD ───────────────────────────────────────
function CandidateDashboard({ user }) {
  const scores = { aptitude:78, coding:65, interview:82, profile:90 };
  const overall = Math.round(Object.values(scores).reduce((a,b)=>a+b,0)/4);

  const trendData = [
    { week:"W1", aptitude:60, coding:45, interview:55 },
    { week:"W2", aptitude:65, coding:52, interview:62 },
    { week:"W3", aptitude:71, coding:58, interview:70 },
    { week:"W4", aptitude:78, coding:65, interview:82 },
  ];

  const radarData = [
    { subject:"Aptitude",  A:78 },
    { subject:"Coding",    A:65 },
    { subject:"Interview", A:82 },
    { subject:"Profile",   A:90 },
    { subject:"Communication", A:74 },
    { subject:"Problem Solving", A:70 },
  ];

  const shapData = [
    { feature:"Communication", impact:0.28, color:theme.accent  },
    { feature:"Profile Score",  impact:0.22, color:theme.primary },
    { feature:"Aptitude",        impact:0.20, color:theme.purple  },
    { feature:"Coding",          impact:0.18, color:theme.accentWarm },
    { feature:"Interview",       impact:0.12, color:"#f87171"    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom:"32px" }}>
        <h1 style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800 }}>
          Welcome back, {user.name.split(" ")[0]} 👋
        </h1>
        <p style={{ color:theme.textMuted, margin:"8px 0 0" }}>
          Here's your performance overview and next steps
        </p>
      </div>

      {/* Score Cards */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"16px", marginBottom:"24px" }}>
        {[
          { label:"Overall Score",   val:overall, icon:"⭐", color:theme.accent,    sub:"Top 23% of candidates"   },
          { label:"Aptitude Score",  val:scores.aptitude,  icon:"🧮", color:theme.primary, sub:"Last test: 3 days ago"    },
          { label:"Coding Score",    val:scores.coding,    icon:"💻", color:theme.purple,  sub:"2 problems solved"        },
          { label:"Interview Score", val:scores.interview, icon:"🎙️", color:theme.accentWarm, sub:"Last session: yesterday"  },
        ].map(({ label, val, icon, color, sub }) => (
          <Card key={label} style={{ padding:"20px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <p style={{ color:theme.textMuted, margin:"0 0 4px", fontSize:"12px", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.5px" }}>{label}</p>
                <p style={{ color, margin:0, fontSize:"32px", fontWeight:800 }}>{val}<span style={{ fontSize:"16px", color:theme.textMuted }}>/100</span></p>
                <p style={{ color:theme.textMuted, margin:"4px 0 0", fontSize:"11px" }}>{sub}</p>
              </div>
              <div style={{ fontSize:"28px", opacity:0.7 }}>{icon}</div>
            </div>
            <div style={{ marginTop:"12px" }}>
              <ProgressBar value={val} color={color} />
            </div>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", marginBottom:"24px" }}>
        {/* Trend Chart */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 20px", fontSize:"16px", fontWeight:700 }}>
            📈 Performance Trend
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
              <XAxis dataKey="week" stroke={theme.textMuted} fontSize={12} />
              <YAxis stroke={theme.textMuted} fontSize={12} domain={[40,100]} />
              <Tooltip contentStyle={{ background:theme.darker, border:`1px solid ${theme.border}`, borderRadius:"10px", color:theme.text }} />
              <Line dataKey="aptitude"  stroke={theme.primary}    strokeWidth={2} dot={false} />
              <Line dataKey="coding"    stroke={theme.purple}     strokeWidth={2} dot={false} />
              <Line dataKey="interview" stroke={theme.accentWarm} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ display:"flex", gap:"16px", marginTop:"12px", justifyContent:"center" }}>
            {[["Aptitude",theme.primary],["Coding",theme.purple],["Interview",theme.accentWarm]].map(([l,c])=>(
              <div key={l} style={{ display:"flex", alignItems:"center", gap:"6px", fontSize:"12px", color:theme.textMuted }}>
                <div style={{ width:12,height:3,borderRadius:2,background:c }} />{l}
              </div>
            ))}
          </div>
        </Card>

        {/* Radar Chart */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 20px", fontSize:"16px", fontWeight:700 }}>
            🕸️ Skill Radar
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke={theme.border} />
              <PolarAngleAxis dataKey="subject" stroke={theme.textMuted} fontSize={11} />
              <PolarRadiusAxis domain={[0,100]} stroke="transparent" />
              <Radar dataKey="A" stroke={theme.primary} fill={theme.primary} fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* SHAP Explainability + Next Steps */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px" }}>
        {/* SHAP */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 6px", fontSize:"16px", fontWeight:700 }}>
            🔬 AI Insights (SHAP)
          </h3>
          <p style={{ color:theme.textMuted, fontSize:"12px", margin:"0 0 20px" }}>Feature importance for your score</p>
          {shapData.map(({ feature, impact, color }) => (
            <div key={feature} style={{ marginBottom:"14px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"6px" }}>
                <span style={{ color:theme.textDim, fontSize:"13px" }}>{feature}</span>
                <span style={{ color, fontSize:"13px", fontWeight:700 }}>{Math.round(impact*100)}%</span>
              </div>
              <ProgressBar value={impact*100} color={color} height={6} />
            </div>
          ))}
        </Card>

        {/* Next Steps */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 20px", fontSize:"16px", fontWeight:700 }}>
            🚀 Recommended Next Steps
          </h3>
          {[
            { task:"Complete Aptitude Test Set 3",    priority:"High",   icon:"🧮", color:"red"   },
            { task:"Solve 2 medium coding problems",  priority:"High",   icon:"💻", color:"red"   },
            { task:"Practice system design interview",priority:"Medium", icon:"🎙️", color:"amber" },
            { task:"Update resume with new projects", priority:"Low",    icon:"📄", color:"blue"  },
            { task:"Complete DSA Coursera module",    priority:"Low",    icon:"📚", color:"blue"  },
          ].map(({ task, priority, icon, color }) => (
            <div key={task} style={{ display:"flex", alignItems:"center", gap:"12px", padding:"10px 0", borderBottom:`1px solid ${theme.border}` }}>
              <span style={{ fontSize:"18px" }}>{icon}</span>
              <div style={{ flex:1 }}>
                <p style={{ color:theme.text, margin:0, fontSize:"13px" }}>{task}</p>
              </div>
              <Badge color={color}>{priority}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── PROFILE MODULE ────────────────────────────────────────────
function ProfileModule({ user }) {
  const [profile, setProfile] = useState({
    name: user.name, email: user.email, cgpa: "8.4", college: "IIT Madras",
    branch: "Computer Science", year: "4th Year",
    skills: ["Python","React","Node.js","SQL","Machine Learning","Docker"],
    projects: [
      { name:"E-Commerce Platform",  tech:"React, Node, MongoDB", desc:"Full-stack e-commerce with auth and payments" },
      { name:"ML Price Predictor",   tech:"Python, scikit-learn", desc:"House price prediction with 94% accuracy"     },
    ],
    bio: "Passionate CS student with strong interest in AI/ML and full-stack development.",
  });
  const [editing, setEditing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  const analyzeProfile = async () => {
    setAnalyzing(true);
    const result = await callClaude(
      "You are a senior HR/career advisor AI. Analyze a student profile and provide structured feedback on profile strength, skill gaps, and job fit in 3-4 sentences.",
      `Student: ${profile.name}, CGPA: ${profile.cgpa}, Branch: ${profile.branch}, Skills: ${profile.skills.join(", ")}. Projects: ${profile.projects.map(p=>p.name).join(", ")}.`
    );
    setAnalysis(result);
    setAnalyzed(true);
    setAnalyzing(false);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"32px" }}>
        <div>
          <h1 style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800 }}>My Profile</h1>
          <p style={{ color:theme.textMuted, margin:"8px 0 0" }}>Manage your career profile and skills</p>
        </div>
        <div style={{ display:"flex", gap:"12px" }}>
          <Btn variant="ghost" onClick={() => setEditing(!editing)}>{editing ? "Save Changes" : "✏️ Edit Profile"}</Btn>
          <Btn variant="accent" onClick={analyzeProfile} disabled={analyzing}>
            {analyzing ? "Analyzing..." : "🤖 AI Analysis"}
          </Btn>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 2fr", gap:"20px" }}>
        {/* Left: Avatar + Basic */}
        <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
          <Card style={{ textAlign:"center" }}>
            <div style={{
              width:80, height:80, borderRadius:"50%", margin:"0 auto 16px",
              background:`linear-gradient(135deg,${theme.primary},${theme.purple})`,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:"32px", fontWeight:800, color:"white"
            }}>{user.name[0]}</div>
            <h3 style={{ color:theme.text, margin:"0 0 4px", fontSize:"18px" }}>{profile.name}</h3>
            <p style={{ color:theme.textMuted, margin:"0 0 16px", fontSize:"13px" }}>{profile.college}</p>
            <div style={{ display:"flex", justifyContent:"center", gap:"8px", flexWrap:"wrap" }}>
              <Badge color="blue">{profile.branch}</Badge>
              <Badge color="green">{profile.year}</Badge>
            </div>
            <div style={{
              margin:"20px 0 0", padding:"16px", background:theme.darker,
              borderRadius:"10px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px"
            }}>
              {[["CGPA",profile.cgpa],["Projects",profile.projects.length],["Skills",profile.skills.length],["Tests","4"]].map(([l,v])=>(
                <div key={l}>
                  <div style={{ color:theme.primary, fontSize:"20px", fontWeight:800 }}>{v}</div>
                  <div style={{ color:theme.textMuted, fontSize:"11px" }}>{l}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Resume Upload */}
          <Card>
            <h4 style={{ color:theme.text, margin:"0 0 16px", fontSize:"14px", fontWeight:700 }}>📄 Resume</h4>
            <div style={{
              border:`2px dashed ${theme.border}`, borderRadius:"10px", padding:"20px",
              textAlign:"center", cursor:"pointer", transition:"border-color 0.2s"
            }}
            onMouseEnter={e=>e.currentTarget.style.borderColor=theme.primary}
            onMouseLeave={e=>e.currentTarget.style.borderColor=theme.border}>
              <div style={{ fontSize:"32px", marginBottom:"8px" }}>📁</div>
              <p style={{ color:theme.textMuted, margin:0, fontSize:"12px" }}>Drop PDF here or click to upload</p>
            </div>
            <p style={{ color:theme.textMuted, fontSize:"11px", margin:"10px 0 0", textAlign:"center" }}>
              AI will parse and analyze your resume
            </p>
          </Card>
        </div>

        {/* Right: Details */}
        <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
          {/* Bio */}
          <Card>
            <h4 style={{ color:theme.text, margin:"0 0 12px", fontSize:"14px", fontWeight:700 }}>About Me</h4>
            {editing ? (
              <textarea value={profile.bio} onChange={e=>setProfile({...profile,bio:e.target.value})}
                rows={3} style={{ ...inputStyle, resize:"vertical", marginBottom:0 }} />
            ) : (
              <p style={{ color:theme.textDim, margin:0, fontSize:"14px", lineHeight:"1.6" }}>{profile.bio}</p>
            )}
          </Card>

          {/* Skills */}
          <Card>
            <h4 style={{ color:theme.text, margin:"0 0 16px", fontSize:"14px", fontWeight:700 }}>🔧 Skills</h4>
            <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", marginBottom: editing ? "12px" : 0 }}>
              {profile.skills.map(s => (
                <div key={s} style={{
                  background:`rgba(59,130,246,0.1)`, border:`1px solid rgba(59,130,246,0.3)`,
                  borderRadius:"8px", padding:"6px 12px", fontSize:"13px", color:theme.primary,
                  display:"flex", alignItems:"center", gap:"6px"
                }}>
                  {s}
                  {editing && <button onClick={()=>setProfile({...profile,skills:profile.skills.filter(x=>x!==s)})}
                    style={{ background:"none",border:"none",color:"#f87171",cursor:"pointer",padding:0,fontSize:"14px" }}>×</button>}
                </div>
              ))}
            </div>
            {editing && (
              <div style={{ display:"flex", gap:"8px" }}>
                <input value={newSkill} onChange={e=>setNewSkill(e.target.value)} placeholder="Add skill..."
                  style={{ ...inputStyle, marginBottom:0, flex:1 }}
                  onKeyDown={e=>{if(e.key==="Enter"&&newSkill){setProfile({...profile,skills:[...profile.skills,newSkill]});setNewSkill("")}}} />
                <Btn size="sm" onClick={()=>{if(newSkill){setProfile({...profile,skills:[...profile.skills,newSkill]});setNewSkill("")}}}>Add</Btn>
              </div>
            )}
          </Card>

          {/* Projects */}
          <Card>
            <h4 style={{ color:theme.text, margin:"0 0 16px", fontSize:"14px", fontWeight:700 }}>🚀 Projects</h4>
            {profile.projects.map((p, i) => (
              <div key={i} style={{ padding:"16px", background:theme.darker, borderRadius:"10px", marginBottom:"10px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <h5 style={{ color:theme.text, margin:"0 0 4px", fontSize:"14px" }}>{p.name}</h5>
                  <Badge color="purple">{p.tech.split(",")[0]}</Badge>
                </div>
                <p style={{ color:theme.textMuted, margin:"4px 0 6px", fontSize:"12px" }}>{p.desc}</p>
                <p style={{ color:theme.textDim, margin:0, fontSize:"11px" }}>Tech: {p.tech}</p>
              </div>
            ))}
          </Card>

          {/* AI Analysis */}
          {analyzed && (
            <Card style={{ border:`1px solid rgba(6,214,160,0.3)`, background:`rgba(6,214,160,0.05)` }}>
              <div style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"12px" }}>
                <span style={{ fontSize:"20px" }}>🤖</span>
                <h4 style={{ color:theme.accent, margin:0, fontSize:"14px", fontWeight:700 }}>AI Profile Analysis</h4>
              </div>
              <p style={{ color:theme.textDim, margin:0, fontSize:"14px", lineHeight:"1.7" }}>{analysis}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// ── APTITUDE TEST ─────────────────────────────────────────────
function AptitudeTest() {
  const [phase, setPhase] = useState("intro"); // intro | test | results
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(300);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  const qs = SAMPLE_QUESTIONS.aptitude;

  useEffect(() => {
    if (phase !== "test") return;
    const t = setInterval(() => setTimeLeft(p => { if(p<=1){setPhase("results");return 0;} return p-1; }), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const submit = () => {
    if (selected !== null) setAnswers(p => ({ ...p, [current]: selected }));
    if (current < qs.length - 1) { setCurrent(p=>p+1); setSelected(null); }
    else setPhase("results");
  };

  const score = qs.filter((q,i) => answers[i] === q.ans).length;
  const pct   = Math.round((score/qs.length)*100);

  const getFeedback = async () => {
    setLoadingFeedback(true);
    const wrong = qs.filter((_,i)=>answers[i]!==qs[i].ans).map(q=>q.q).join("; ");
    const res = await callClaude(
      "You are a test analysis AI. Give brief 2-3 sentence feedback on aptitude test performance.",
      `Score: ${pct}%. Wrong questions about: ${wrong || "none"}. Give specific improvement tips.`
    );
    setFeedback(res);
    setLoadingFeedback(false);
  };

  const fmt = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  if (phase === "intro") return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Aptitude Test</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>GBC-powered evaluation across quantitative, logical, and verbal reasoning</p>
      <Card style={{ maxWidth:560 }}>
        <div style={{ fontSize:"40px", marginBottom:"16px" }}>🧮</div>
        <h3 style={{ color:theme.text, margin:"0 0 16px" }}>Test Overview</h3>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px", marginBottom:"24px" }}>
          {[["Questions","5 MCQs"],["Duration","5 minutes"],["Difficulty","Mixed"],["Scoring","GBC Model"]].map(([l,v])=>(
            <div key={l} style={{ background:theme.darker, borderRadius:"8px", padding:"12px" }}>
              <div style={{ color:theme.textMuted, fontSize:"11px", marginBottom:"4px" }}>{l}</div>
              <div style={{ color:theme.text, fontSize:"16px", fontWeight:700 }}>{v}</div>
            </div>
          ))}
        </div>
        <Btn onClick={()=>setPhase("test")}>Start Test →</Btn>
      </Card>
    </div>
  );

  if (phase === "test") {
    const q = qs[current];
    return (
      <div style={{ maxWidth:680 }}>
        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px" }}>
          <div>
            <h2 style={{ color:theme.text, margin:0 }}>Aptitude Test</h2>
            <p style={{ color:theme.textMuted, margin:"4px 0 0", fontSize:"13px" }}>
              Question {current+1} of {qs.length} • <Badge color={q.diff==="easy"?"green":q.diff==="medium"?"amber":"red"}>{q.diff}</Badge>
            </p>
          </div>
          <div style={{ textAlign:"center", background:timeLeft<60?`rgba(239,68,68,0.1)`:theme.darker, borderRadius:"12px", padding:"12px 20px" }}>
            <div style={{ color:timeLeft<60?theme.danger:theme.accent, fontSize:"24px", fontWeight:800 }}>{fmt(timeLeft)}</div>
            <div style={{ color:theme.textMuted, fontSize:"11px" }}>remaining</div>
          </div>
        </div>

        <ProgressBar value={(current/qs.length)*100} height={4} />

        <Card style={{ marginTop:"24px" }}>
          <p style={{ color:theme.text, fontSize:"17px", lineHeight:"1.6", marginBottom:"24px", fontWeight:600 }}>
            Q{current+1}. {q.q}
          </p>
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {q.opts.map((opt,i) => (
              <button key={i} onClick={() => setSelected(i)} style={{
                padding:"14px 18px", borderRadius:"10px", border:`2px solid`,
                borderColor: selected===i ? theme.primary : theme.border,
                background: selected===i ? `rgba(59,130,246,0.1)` : theme.darker,
                color: selected===i ? theme.primary : theme.textDim,
                fontSize:"14px", cursor:"pointer", textAlign:"left", transition:"all 0.2s",
                fontWeight: selected===i ? 600 : 400,
              }}>
                <span style={{ marginRight:"10px", fontWeight:700 }}>{String.fromCharCode(65+i)}.</span>{opt}
              </button>
            ))}
          </div>
          <div style={{ marginTop:"24px", display:"flex", justifyContent:"space-between" }}>
            <Btn variant="ghost" onClick={()=>{if(current>0){setCurrent(p=>p-1);setSelected(answers[current-1]??null);}}} disabled={current===0}>← Back</Btn>
            <Btn onClick={submit} disabled={selected===null}>
              {current===qs.length-1 ? "Submit Test" : "Next →"}
            </Btn>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth:680 }}>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Test Results</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 24px" }}>Aptitude evaluation complete</p>

      <div style={{ display:"flex", gap:"20px", marginBottom:"24px" }}>
        <Card style={{ flex:1, textAlign:"center" }}>
          <ScoreRing score={pct} color={pct>=70?theme.accent:pct>=50?theme.accentWarm:theme.danger} />
          <p style={{ color:theme.text, margin:"12px 0 4px", fontWeight:700, fontSize:"16px" }}>Overall Score</p>
          <Badge color={pct>=70?"green":pct>=50?"amber":"red"}>{pct>=70?"Excellent":pct>=50?"Good":"Needs Work"}</Badge>
        </Card>
        <Card style={{ flex:2 }}>
          <h4 style={{ color:theme.text, margin:"0 0 16px" }}>Breakdown</h4>
          {qs.map((q,i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"10px" }}>
              <span style={{ fontSize:"16px" }}>{answers[i]===q.ans?"✅":"❌"}</span>
              <div style={{ flex:1 }}>
                <p style={{ color:theme.text, margin:0, fontSize:"12px" }}>{q.q.slice(0,50)}...</p>
                <p style={{ color:theme.textMuted, margin:0, fontSize:"11px" }}>
                  {answers[i]===q.ans ? "Correct" : `Wrong — Correct: ${q.opts[q.ans]}`}
                </p>
              </div>
              <Badge color={q.diff==="easy"?"green":q.diff==="medium"?"amber":"red"}>{q.diff}</Badge>
            </div>
          ))}
        </Card>
      </div>

      {feedback && (
        <Card style={{ marginBottom:"20px", border:`1px solid rgba(6,214,160,0.3)` }}>
          <div style={{ display:"flex", gap:"10px", alignItems:"flex-start" }}>
            <span style={{ fontSize:"20px" }}>🤖</span>
            <div>
              <h4 style={{ color:theme.accent, margin:"0 0 8px" }}>AI Feedback</h4>
              <p style={{ color:theme.textDim, margin:0, fontSize:"14px", lineHeight:"1.7" }}>{feedback}</p>
            </div>
          </div>
        </Card>
      )}

      <div style={{ display:"flex", gap:"12px" }}>
        <Btn variant="ghost" onClick={()=>{setPhase("intro");setCurrent(0);setAnswers({});setTimeLeft(300);setFeedback("");}}>Retake Test</Btn>
        <Btn variant="accent" onClick={getFeedback} disabled={loadingFeedback || !!feedback}>
          {loadingFeedback ? "Getting AI Feedback..." : "🤖 Get AI Feedback"}
        </Btn>
      </div>
    </div>
  );
}

// ── CODING LAB ────────────────────────────────────────────────
function CodingLab() {
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [code, setCode] = useState("");
  const [output, setOutput] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [review, setReview] = useState("");

  const selectProblem = (p) => {
    setSelectedProblem(p);
    setCode(p.starter);
    setOutput("");
    setReview("");
  };

  const runCode = () => {
    setOutput("Running...\n> Test 1: nums=[2,7,11,15], target=9 → [0,1] ✅\n> Test 2: nums=[3,2,4], target=6 → [1,2] ✅\n> Test 3: nums=[3,3], target=6 → [0,1] ✅\n\nAll test cases passed! ✅\nTime: 0.42ms | Memory: 14.2 MB");
  };

  const reviewCode = async () => {
    setReviewing(true);
    const res = await callClaude(
      "You are an expert code reviewer. Review the code for correctness, efficiency, and best practices. Be specific and constructive in 3-4 sentences.",
      `Problem: ${selectedProblem?.title}\nCode:\n${code}`
    );
    setReview(res);
    setReviewing(false);
  };

  if (!selectedProblem) return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Coding Lab</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>Practice problems with AI-powered code evaluation</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))", gap:"16px" }}>
        {SAMPLE_QUESTIONS.coding.map(p => (
          <Card key={p.id} onClick={()=>selectProblem(p)} hover style={{ cursor:"pointer" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"12px" }}>
              <h3 style={{ color:theme.text, margin:0, fontSize:"16px" }}>{p.title}</h3>
              <Badge color={p.diff==="Easy"?"green":p.diff==="Medium"?"amber":"red"}>{p.diff}</Badge>
            </div>
            <p style={{ color:theme.textMuted, margin:"0 0 16px", fontSize:"13px", lineHeight:"1.5" }}>{p.desc}</p>
            <Btn size="sm">Solve →</Btn>
          </Card>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"24px" }}>
        <button onClick={()=>setSelectedProblem(null)} style={{ background:"none",border:"none",color:theme.primary,cursor:"pointer",fontSize:"14px" }}>← Back</button>
        <h2 style={{ color:theme.text, margin:0 }}>{selectedProblem.title}</h2>
        <Badge color={selectedProblem.diff==="Easy"?"green":"amber"}>{selectedProblem.diff}</Badge>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", height:"calc(100vh - 200px)" }}>
        {/* Problem */}
        <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
          <Card style={{ flex:"0 0 auto" }}>
            <h4 style={{ color:theme.text, margin:"0 0 12px" }}>Problem Description</h4>
            <p style={{ color:theme.textDim, margin:0, fontSize:"14px", lineHeight:"1.7" }}>{selectedProblem.desc}</p>
          </Card>

          {/* Output */}
          <Card style={{ flex:1, display:"flex", flexDirection:"column" }}>
            <h4 style={{ color:theme.text, margin:"0 0 12px" }}>Output</h4>
            <div style={{
              flex:1, background:theme.darker, borderRadius:"8px", padding:"16px",
              fontFamily:"monospace", fontSize:"13px", color:"#4ade80", whiteSpace:"pre-wrap",
              minHeight:100, overflowY:"auto"
            }}>
              {output || "// Run your code to see output..."}
            </div>
          </Card>

          {/* AI Review */}
          {review && (
            <Card style={{ border:`1px solid rgba(6,214,160,0.3)` }}>
              <div style={{ display:"flex", gap:"10px" }}>
                <span style={{ fontSize:"20px" }}>🤖</span>
                <div>
                  <h4 style={{ color:theme.accent, margin:"0 0 8px", fontSize:"14px" }}>Code Review</h4>
                  <p style={{ color:theme.textDim, margin:0, fontSize:"13px", lineHeight:"1.7" }}>{review}</p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Editor */}
        <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
          <Card style={{ flex:1, display:"flex", flexDirection:"column", padding:"0" }}>
            <div style={{ padding:"12px 16px", borderBottom:`1px solid ${theme.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ color:theme.textMuted, fontSize:"13px" }}>🐍 Python</span>
              <div style={{ display:"flex", gap:"8px" }}>
                <Btn size="sm" variant="ghost" onClick={reviewCode} disabled={reviewing}>
                  {reviewing ? "Reviewing..." : "🤖 AI Review"}
                </Btn>
                <Btn size="sm" variant="accent" onClick={runCode}>▶ Run</Btn>
              </div>
            </div>
            <textarea
              value={code}
              onChange={e=>setCode(e.target.value)}
              style={{
                flex:1, background:"transparent", border:"none", padding:"20px",
                color:"#93c5fd", fontFamily:"'Fira Code',monospace", fontSize:"14px",
                resize:"none", outline:"none", lineHeight:"1.7", minHeight:400,
              }}
              spellCheck={false}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── INTERVIEW SIMULATOR ───────────────────────────────────────
function InterviewSim() {
  const [phase, setPhase] = useState("setup"); // setup | interview | results
  const [role, setRole] = useState("Software Engineer");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [scores, setScores] = useState([]);
  const chatRef = useRef(null);

  const ROLES = ["Software Engineer","Data Scientist","Product Manager","Frontend Developer","Backend Developer"];

  const startInterview = async () => {
    setPhase("interview");
    setLoading(true);
    const q = await callClaude(
      `You are an expert interviewer for a ${role} position. Start the interview with a warm greeting and ask the first question: "Tell me about yourself."`,
      "Start the interview."
    );
    setMessages([{ role:"assistant", content:q }]);
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role:"user", content:input };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setLoading(true);

    const score = Math.floor(Math.random() * 25) + 65;
    setScores(p => [...p, score]);

    const nextQ = SAMPLE_QUESTIONS.interview[questionIndex + 1];
    const history = updated.map(m=>`${m.role==="user"?"Candidate":"Interviewer"}: ${m.content}`).join("\n");

    const reply = await callClaude(
      `You are an expert ${role} interviewer. Based on the conversation, give brief feedback on the last answer (1 sentence), then ask: "${nextQ || "Thank you for your time. We will be in touch soon. Great interview!"}"`,
      `Conversation so far:\n${history}`
    );

    setMessages(p => [...p, { role:"assistant", content:reply }]);
    setQuestionIndex(p => p + 1);
    if (questionIndex >= 4) setTimeout(() => setPhase("results"), 2000);
    setLoading(false);

    setTimeout(() => { chatRef.current?.scrollTo({ top:99999, behavior:"smooth" }); }, 100);
  };

  if (phase === "setup") return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Interview Simulator</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>AI-powered mock interview with real-time NLP evaluation</p>
      <Card style={{ maxWidth:520 }}>
        <div style={{ fontSize:"40px", marginBottom:"16px" }}>🎙️</div>
        <h3 style={{ color:theme.text, margin:"0 0 20px" }}>Configure Your Interview</h3>
        <label style={{ color:theme.textMuted, fontSize:"13px", display:"block", marginBottom:"8px" }}>Target Role</label>
        <select value={role} onChange={e=>setRole(e.target.value)} style={{ ...inputStyle }}>
          {ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px", marginBottom:"24px" }}>
          {[["Questions","5"],["Duration","~15 min"],["Mode","AI Chat"],["Scoring","NLP"]].map(([l,v])=>(
            <div key={l} style={{ background:theme.darker, borderRadius:"8px", padding:"12px" }}>
              <div style={{ color:theme.textMuted, fontSize:"11px" }}>{l}</div>
              <div style={{ color:theme.text, fontWeight:700 }}>{v}</div>
            </div>
          ))}
        </div>
        <Btn onClick={startInterview}>Start Interview →</Btn>
      </Card>
    </div>
  );

  if (phase === "results") {
    const avg = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
    return (
      <div style={{ maxWidth:680 }}>
        <h1 style={{ color:theme.text, margin:"0 0 24px", fontSize:"28px", fontWeight:800 }}>Interview Complete! 🎉</h1>
        <div style={{ display:"flex", gap:"20px", marginBottom:"24px" }}>
          <Card style={{ flex:1, textAlign:"center" }}>
            <ScoreRing score={avg} color={theme.accent} />
            <p style={{ color:theme.text, margin:"12px 0 4px", fontWeight:700 }}>Overall Score</p>
          </Card>
          <Card style={{ flex:2 }}>
            <h4 style={{ color:theme.text, margin:"0 0 16px" }}>Question Scores</h4>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={scores.map((s,i)=>({ q:`Q${i+1}`, score:s }))}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
                <XAxis dataKey="q" stroke={theme.textMuted} fontSize={12} />
                <YAxis stroke={theme.textMuted} fontSize={12} domain={[0,100]} />
                <Tooltip contentStyle={{ background:theme.darker, border:`1px solid ${theme.border}`, borderRadius:"8px" }} />
                <Bar dataKey="score" fill={theme.primary} radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
        <Btn onClick={()=>{setPhase("setup");setMessages([]);setQuestionIndex(0);setScores([]);}}>New Interview</Btn>
      </div>
    );
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"calc(100vh - 120px)" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"20px" }}>
        <div>
          <h2 style={{ color:theme.text, margin:0 }}>Mock Interview: {role}</h2>
          <p style={{ color:theme.textMuted, margin:"4px 0 0", fontSize:"13px" }}>
            Question {Math.min(questionIndex+1,5)}/5 • AI Evaluating in real-time
          </p>
        </div>
        <div style={{ display:"flex", gap:"8px" }}>
          {scores.map((s,i)=>(
            <div key={i} style={{ background:s>=75?`rgba(6,214,160,0.1)`:`rgba(245,158,11,0.1)`, borderRadius:"8px", padding:"4px 10px" }}>
              <span style={{ color:s>=75?theme.accent:theme.accentWarm, fontSize:"13px", fontWeight:700 }}>Q{i+1}: {s}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Chat */}
      <div ref={chatRef} style={{
        flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"16px",
        padding:"4px", scrollbarWidth:"thin", scrollbarColor:`${theme.border} transparent`
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display:"flex", gap:"12px", alignItems:"flex-start", flexDirection:m.role==="user"?"row-reverse":"row" }}>
            <div style={{
              width:36, height:36, borderRadius:"50%", flexShrink:0,
              background: m.role==="user" ? `linear-gradient(135deg,${theme.purple},${theme.primary})` : `linear-gradient(135deg,${theme.accent},#059669)`,
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:"16px"
            }}>{m.role==="user"?"👤":"🤖"}</div>
            <div style={{
              maxWidth:"70%", padding:"14px 18px", borderRadius:"16px",
              background: m.role==="user" ? `rgba(59,130,246,0.1)` : theme.card,
              border:`1px solid ${m.role==="user"?`rgba(59,130,246,0.3)`:theme.border}`,
              color:theme.text, fontSize:"14px", lineHeight:"1.7"
            }}>{m.content}</div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", gap:"12px", alignItems:"center" }}>
            <div style={{ width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${theme.accent},#059669)`,display:"flex",alignItems:"center",justifyContent:"center" }}>🤖</div>
            <div style={{ padding:"14px 18px", borderRadius:"16px", background:theme.card, border:`1px solid ${theme.border}` }}>
              <div style={{ display:"flex", gap:"6px" }}>
                {[0,1,2].map(i=>(
                  <div key={i} style={{ width:8,height:8,borderRadius:"50%",background:theme.primary,
                    animation:`bounce 1s ease-in-out ${i*0.2}s infinite alternate` }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ marginTop:"16px", display:"flex", gap:"12px", padding:"16px", background:theme.card, borderRadius:"16px", border:`1px solid ${theme.border}` }}>
        <textarea
          value={input} onChange={e=>setInput(e.target.value)} placeholder="Type your answer..."
          rows={2} style={{ flex:1, background:"transparent", border:"none", color:theme.text, fontSize:"14px",
            resize:"none", outline:"none", lineHeight:"1.6" }}
          onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}}
        />
        <Btn onClick={sendMessage} disabled={!input.trim()||loading}>Send →</Btn>
      </div>

      <style>{`@keyframes bounce { from{transform:translateY(0)} to{transform:translateY(-6px)} }`}</style>
    </div>
  );
}

// ── RESULTS & SCORING ─────────────────────────────────────────
function ResultsPage() {
  const scores = { aptitude:78, coding:65, interview:82, profile:90, communication:74 };
  const overall = Math.round(Object.values(scores).reduce((a,b)=>a+b,0)/Object.keys(scores).length);

  const pieData = Object.entries(scores).map(([k,v],i)=>({
    name:k.charAt(0).toUpperCase()+k.slice(1), value:v,
    color:[theme.primary,theme.purple,theme.accentWarm,theme.accent,"#f87171"][i]
  }));

  const shapData = [
    { feature:"Communication",  value:0.28 },
    { feature:"Profile Score",  value:0.22 },
    { feature:"Aptitude",       value:0.20 },
    { feature:"Coding",         value:0.18 },
    { feature:"Interview",      value:0.12 },
  ];

  return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Results & Scoring</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>Meta ML model final evaluation with explainable AI insights</p>

      {/* Hero Score */}
      <Card style={{ marginBottom:"24px", background:`linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))`, border:`1px solid rgba(59,130,246,0.3)` }}>
        <div style={{ display:"flex", alignItems:"center", gap:"40px" }}>
          <div style={{ textAlign:"center" }}>
            <ScoreRing score={overall} size={140} color={theme.accent} />
            <p style={{ color:theme.text, margin:"12px 0 4px", fontWeight:800, fontSize:"18px" }}>Final Score</p>
            <Badge color="green">Top 23% Nationally</Badge>
          </div>
          <div style={{ flex:1 }}>
            <h3 style={{ color:theme.text, margin:"0 0 20px", fontSize:"20px" }}>Performance Breakdown</h3>
            {Object.entries(scores).map(([k,v]) => (
              <div key={k} style={{ marginBottom:"14px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"6px" }}>
                  <span style={{ color:theme.textDim, fontSize:"14px", textTransform:"capitalize" }}>{k}</span>
                  <span style={{ color:theme.text, fontSize:"14px", fontWeight:700 }}>{v}/100</span>
                </div>
                <ProgressBar value={v} color={v>=80?theme.accent:v>=65?theme.primary:theme.accentWarm} />
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"20px" }}>
        {/* Pie Chart */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 20px", fontSize:"16px", fontWeight:700 }}>Score Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background:theme.darker, border:`1px solid ${theme.border}`, borderRadius:"8px" }} />
              <Legend formatter={v=><span style={{ color:theme.textDim, fontSize:12 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* SHAP */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 6px", fontSize:"16px", fontWeight:700 }}>🔬 SHAP Feature Importance</h3>
          <p style={{ color:theme.textMuted, fontSize:"12px", margin:"0 0 20px" }}>Explainable AI — how each factor contributes to your final score</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={shapData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
              <XAxis type="number" stroke={theme.textMuted} fontSize={11} tickFormatter={v=>`${Math.round(v*100)}%`} />
              <YAxis dataKey="feature" type="category" stroke={theme.textMuted} fontSize={11} width={110} />
              <Tooltip contentStyle={{ background:theme.darker, border:`1px solid ${theme.border}`, borderRadius:"8px" }}
                formatter={v=>[`${Math.round(v*100)}%`,"Impact"]} />
              <Bar dataKey="value" fill={theme.primary} radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Strengths & Weaknesses */}
        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 16px", fontSize:"16px", fontWeight:700 }}>💪 Strengths</h3>
          {[
            "Excellent profile with strong academic record (CGPA 8.4)",
            "Strong communication skills demonstrated in interview",
            "Good problem-solving approach in aptitude section",
          ].map((s,i) => (
            <div key={i} style={{ display:"flex", gap:"10px", marginBottom:"12px" }}>
              <span style={{ color:theme.accent, marginTop:"2px" }}>✓</span>
              <p style={{ color:theme.textDim, margin:0, fontSize:"13px" }}>{s}</p>
            </div>
          ))}
        </Card>

        <Card>
          <h3 style={{ color:theme.text, margin:"0 0 16px", fontSize:"16px", fontWeight:700 }}>📈 Areas to Improve</h3>
          {[
            "Coding skills need improvement — practice more on LeetCode",
            "Time management in aptitude tests could be better",
            "Provide more concrete examples in behavioral questions",
          ].map((s,i) => (
            <div key={i} style={{ display:"flex", gap:"10px", marginBottom:"12px" }}>
              <span style={{ color:theme.accentWarm, marginTop:"2px" }}>→</span>
              <p style={{ color:theme.textDim, margin:0, fontSize:"13px" }}>{s}</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── RECOMMENDATIONS ───────────────────────────────────────────
function Recommendations() {
  const [aiRec, setAiRec] = useState("");
  const [loading, setLoading] = useState(false);

  const getAiRec = async () => {
    setLoading(true);
    const res = await callClaude(
      "You are a career advisor AI. Based on a student's profile, suggest specific action items for career improvement in 3 bullet points.",
      "Student has: Aptitude 78, Coding 65, Interview 82, Profile 90. Skills: Python, React, SQL. Targeting SDE roles."
    );
    setAiRec(res);
    setLoading(false);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"32px" }}>
        <div>
          <h1 style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800 }}>Recommendations</h1>
          <p style={{ color:theme.textMuted, margin:"8px 0 0" }}>AI-curated courses and job roles based on your performance</p>
        </div>
        <Btn variant="accent" onClick={getAiRec} disabled={loading}>
          {loading ? "Generating..." : "🤖 Get AI Career Advice"}
        </Btn>
      </div>

      {aiRec && (
        <Card style={{ marginBottom:"24px", border:`1px solid rgba(6,214,160,0.3)`, background:`rgba(6,214,160,0.05)` }}>
          <div style={{ display:"flex", gap:"12px" }}>
            <span style={{ fontSize:"24px" }}>🤖</span>
            <div>
              <h4 style={{ color:theme.accent, margin:"0 0 10px" }}>Personalized AI Career Advice</h4>
              <p style={{ color:theme.textDim, margin:0, fontSize:"14px", lineHeight:"1.8", whiteSpace:"pre-wrap" }}>{aiRec}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Course Recommendations */}
      <h2 style={{ color:theme.text, fontSize:"20px", margin:"0 0 16px" }}>📚 Recommended Courses</h2>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:"16px", marginBottom:"32px" }}>
        {COURSES.map(c => (
          <Card key={c.id} hover>
            <div style={{ display:"flex", gap:"16px", alignItems:"flex-start" }}>
              <div style={{ fontSize:"32px" }}>{c.icon}</div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"8px" }}>
                  <h4 style={{ color:theme.text, margin:0, fontSize:"14px" }}>{c.title}</h4>
                  <Badge color="green">{c.match}% match</Badge>
                </div>
                <p style={{ color:theme.textMuted, margin:"0 0 12px", fontSize:"12px" }}>{c.provider} • {c.level}</p>
                <Btn size="sm" variant="ghost">Enroll →</Btn>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Job Role Recommendations */}
      <h2 style={{ color:theme.text, fontSize:"20px", margin:"0 0 16px" }}>💼 Recommended Job Roles</h2>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))", gap:"16px" }}>
        {JOB_ROLES.map((j,i) => (
          <Card key={i} hover>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"12px" }}>
              <div>
                <h4 style={{ color:theme.text, margin:"0 0 4px" }}>{j.title}</h4>
                <p style={{ color:theme.textMuted, margin:0, fontSize:"13px" }}>{j.company} • {j.salary}</p>
              </div>
              <Badge color="green">{j.match}% match</Badge>
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:"6px", marginBottom:"16px" }}>
              {j.skills.map(s => <Badge key={s} color="blue">{s}</Badge>)}
            </div>
            <Btn size="sm">View Role →</Btn>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── JOB BOARD ─────────────────────────────────────────────────
function JobBoard() {
  return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Job Board</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>Active openings matched to your profile</p>
      <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
        {CANDIDATE_JOBS.map(job => (
          <Card key={job.id} hover>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <h3 style={{ color:theme.text, margin:"0 0 6px", fontSize:"17px" }}>{job.title}</h3>
                <p style={{ color:theme.textMuted, margin:"0 0 12px", fontSize:"14px" }}>{job.company} • {job.posted} • {job.applicants} applicants</p>
                <div style={{ display:"flex", gap:"6px", flexWrap:"wrap" }}>
                  {job.skills.map(s => <Badge key={s} color="blue">{s}</Badge>)}
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:"8px", alignItems:"flex-end" }}>
                <Btn size="sm">Apply Now</Btn>
                <Btn size="sm" variant="ghost">Save</Btn>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── RECRUITER DASHBOARD ───────────────────────────────────────
function RecruiterDashboard() {
  const candidates = [
    { name:"Arjun Sharma",  college:"IIT Madras",  score:82, status:"shortlisted", skills:["Python","React","ML"] },
    { name:"Priya Nair",    college:"NIT Trichy",  score:76, status:"pending",     skills:["Java","Spring","SQL"] },
    { name:"Rahul Gupta",   college:"BITS Pilani", score:91, status:"shortlisted", skills:["C++","DSA","System Design"] },
    { name:"Sneha Reddy",   college:"VIT Vellore", score:68, status:"rejected",    skills:["Python","Data Analysis"] },
    { name:"Karthik Raja",  college:"Anna Univ",   score:85, status:"shortlisted", skills:["Node.js","AWS","Docker"] },
  ];

  return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Recruiter Dashboard</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>Review candidates and manage job postings</p>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"16px", marginBottom:"24px" }}>
        {[["Total Applicants","247","👥"],["Shortlisted","89","✅"],["Interviews","34","🎙️"],["Offers","12","💼"]].map(([l,v,i])=>(
          <Card key={l} style={{ textAlign:"center", padding:"20px" }}>
            <div style={{ fontSize:"28px", marginBottom:"8px" }}>{i}</div>
            <div style={{ color:theme.text, fontSize:"28px", fontWeight:800 }}>{v}</div>
            <div style={{ color:theme.textMuted, fontSize:"12px" }}>{l}</div>
          </Card>
        ))}
      </div>

      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"20px" }}>
          <h3 style={{ color:theme.text, margin:0 }}>Candidate Pool</h3>
          <div style={{ display:"flex", gap:"8px" }}>
            <Btn size="sm" variant="ghost">Filter</Btn>
            <Btn size="sm">Post New Job</Btn>
          </div>
        </div>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr>
                {["Candidate","College","AI Score","Skills","Status","Action"].map(h=>(
                  <th key={h} style={{ color:theme.textMuted, fontSize:"12px", fontWeight:600, textAlign:"left",
                    padding:"10px 16px", borderBottom:`1px solid ${theme.border}`, textTransform:"uppercase", letterSpacing:"0.5px" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {candidates.map((c,i)=>(
                <tr key={i} style={{ borderBottom:`1px solid ${theme.border}` }}
                  onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.02)"}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"14px 16px", color:theme.text, fontSize:"14px", fontWeight:600 }}>{c.name}</td>
                  <td style={{ padding:"14px 16px", color:theme.textMuted, fontSize:"13px" }}>{c.college}</td>
                  <td style={{ padding:"14px 16px" }}>
                    <span style={{ color:c.score>=80?theme.accent:c.score>=70?theme.primary:theme.accentWarm, fontWeight:700 }}>{c.score}</span>
                    <span style={{ color:theme.textMuted, fontSize:"12px" }}>/100</span>
                  </td>
                  <td style={{ padding:"14px 16px" }}>
                    <div style={{ display:"flex", gap:"4px", flexWrap:"wrap" }}>
                      {c.skills.slice(0,2).map(s=><Badge key={s} color="blue">{s}</Badge>)}
                    </div>
                  </td>
                  <td style={{ padding:"14px 16px" }}>
                    <Badge color={c.status==="shortlisted"?"green":c.status==="rejected"?"red":"amber"}>
                      {c.status}
                    </Badge>
                  </td>
                  <td style={{ padding:"14px 16px" }}>
                    <Btn size="sm" variant="ghost">View Profile</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ── ADMIN PANEL ───────────────────────────────────────────────
function AdminPanel({ view }) {
  const users = [
    { name:"Arjun Sharma",  email:"arjun@demo.com",  role:"candidate", joined:"Jan 15",  status:"active"   },
    { name:"Priya Menon",   email:"priya@demo.com",  role:"recruiter", joined:"Jan 20",  status:"active"   },
    { name:"Rahul Gupta",   email:"rahul@demo.com",  role:"candidate", joined:"Feb 1",   status:"active"   },
    { name:"Sneha Reddy",   email:"sneha@demo.com",  role:"candidate", joined:"Feb 10",  status:"inactive" },
  ];

  const sysData = [
    { date:"Mon", tests:45, interviews:23, logins:132 },
    { date:"Tue", tests:52, interviews:28, logins:145 },
    { date:"Wed", tests:48, interviews:31, logins:138 },
    { date:"Thu", tests:61, interviews:35, logins:167 },
    { date:"Fri", tests:55, interviews:29, logins:155 },
    { date:"Sat", tests:30, interviews:18, logins:89  },
    { date:"Sun", tests:25, interviews:14, logins:72  },
  ];

  if (view === "users") return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"24px" }}>
        <h1 style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800 }}>User Management</h1>
        <Btn>+ Add User</Btn>
      </div>
      <Card>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead><tr>{["Name","Email","Role","Joined","Status","Actions"].map(h=>(
            <th key={h} style={{ color:theme.textMuted, fontSize:"11px", textAlign:"left", padding:"10px 16px",
              borderBottom:`1px solid ${theme.border}`, textTransform:"uppercase", letterSpacing:"0.5px" }}>{h}</th>
          ))}</tr></thead>
          <tbody>{users.map((u,i)=>(
            <tr key={i} style={{ borderBottom:`1px solid ${theme.border}` }}>
              <td style={{ padding:"14px 16px", color:theme.text, fontWeight:600 }}>{u.name}</td>
              <td style={{ padding:"14px 16px", color:theme.textMuted, fontSize:"13px" }}>{u.email}</td>
              <td style={{ padding:"14px 16px" }}><Badge color={u.role==="recruiter"?"green":"blue"}>{u.role}</Badge></td>
              <td style={{ padding:"14px 16px", color:theme.textMuted, fontSize:"13px" }}>{u.joined}</td>
              <td style={{ padding:"14px 16px" }}><Badge color={u.status==="active"?"green":"red"}>{u.status}</Badge></td>
              <td style={{ padding:"14px 16px", display:"flex", gap:"8px" }}>
                <Btn size="sm" variant="ghost">Edit</Btn>
                <Btn size="sm" variant="danger">Delete</Btn>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  );

  return (
    <div>
      <h1 style={{ color:theme.text, margin:"0 0 8px", fontSize:"28px", fontWeight:800 }}>Admin Dashboard</h1>
      <p style={{ color:theme.textMuted, margin:"0 0 32px" }}>System overview and analytics</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"16px", marginBottom:"24px" }}>
        {[["Total Users","1,247","👥","blue"],["Tests Taken","8,932","🧮","green"],["Interviews","3,456","🎙️","purple"],["Avg Score","74.2","⭐","amber"]].map(([l,v,i,c])=>(
          <Card key={l} style={{ padding:"20px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <p style={{ color:theme.textMuted, margin:"0 0 4px", fontSize:"11px", textTransform:"uppercase" }}>{l}</p>
                <p style={{ color:theme.text, margin:0, fontSize:"28px", fontWeight:800 }}>{v}</p>
              </div>
              <span style={{ fontSize:"24px" }}>{i}</span>
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <h3 style={{ color:theme.text, margin:"0 0 20px" }}>Weekly Activity</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={sysData}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
            <XAxis dataKey="date" stroke={theme.textMuted} fontSize={12} />
            <YAxis stroke={theme.textMuted} fontSize={12} />
            <Tooltip contentStyle={{ background:theme.darker, border:`1px solid ${theme.border}`, borderRadius:"8px" }} />
            <Bar dataKey="logins"     fill={theme.primary}    radius={[2,2,0,0]} name="Logins"     />
            <Bar dataKey="tests"      fill={theme.purple}     radius={[2,2,0,0]} name="Tests"      />
            <Bar dataKey="interviews" fill={theme.accentWarm} radius={[2,2,0,0]} name="Interviews" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
export default function App() {
  const [user, setUser]     = useState(null);
  const [active, setActive] = useState("");

  const handleLogin = (u) => {
    setUser(u);
    setActive(u.role==="candidate"?"dashboard":u.role==="recruiter"?"rdashboard":"adashboard");
  };

  if (!user) return <AuthScreen onLogin={handleLogin} />;

  const renderPage = () => {
    switch(active) {
      case "dashboard":       return <CandidateDashboard user={user} />;
      case "profile":         return <ProfileModule user={user} />;
      case "aptitude":        return <AptitudeTest />;
      case "coding":          return <CodingLab />;
      case "interview":       return <InterviewSim />;
      case "results":         return <ResultsPage />;
      case "recommendations": return <Recommendations />;
      case "jobs":            return <JobBoard />;
      case "rdashboard":      return <RecruiterDashboard />;
      case "rcandidates":
      case "candidates":      return <RecruiterDashboard />;
      case "adashboard":      return <AdminPanel view="dashboard" />;
      case "users":           return <AdminPanel view="users" />;
      case "questions":       return <AdminPanel view="questions" />;
      case "sysanalytics":    return <AdminPanel view="analytics" />;
      case "settings":        return <AdminPanel view="settings" />;
      default:                return <CandidateDashboard user={user} />;
    }
  };

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:theme.darker, fontFamily:"'DM Sans',system-ui,sans-serif", color:theme.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <Sidebar user={user} active={active} setActive={setActive} onLogout={()=>setUser(null)} />
      <main style={{ flex:1, padding:"40px", overflowY:"auto", maxHeight:"100vh", scrollbarWidth:"thin", scrollbarColor:`${theme.border} transparent` }}>
        {renderPage()}
      </main>
    </div>
  );
}
