-- InterviewIQ Database Schema
-- PostgreSQL

-- USERS
CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(255) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    name        VARCHAR(255) NOT NULL,
    role        VARCHAR(50)  NOT NULL CHECK (role IN ('candidate','recruiter','admin')),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- CANDIDATE PROFILES
CREATE TABLE candidate_profiles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    cgpa        DECIMAL(3,2),
    college     VARCHAR(255),
    branch      VARCHAR(255),
    year        VARCHAR(50),
    bio         TEXT,
    skills      TEXT[],
    resume_url  VARCHAR(500),
    embedding   BYTEA,                        -- SBERT embedding (binary)
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- PROJECTS
CREATE TABLE projects (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id  UUID REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    tech_stack  VARCHAR(500),
    description TEXT,
    url         VARCHAR(500),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- APTITUDE RESULTS
CREATE TABLE aptitude_results (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    score       INTEGER NOT NULL,
    correct     INTEGER NOT NULL,
    total       INTEGER NOT NULL,
    time_taken  INTEGER,                       -- seconds
    answers     JSONB,
    percentile  INTEGER,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- APTITUDE QUESTIONS
CREATE TABLE aptitude_questions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question    TEXT NOT NULL,
    options     TEXT[] NOT NULL,
    answer_idx  INTEGER NOT NULL,
    difficulty  VARCHAR(20) CHECK (difficulty IN ('easy','medium','hard')),
    category    VARCHAR(50),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- CODING PROBLEMS
CREATE TABLE coding_problems (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title       VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    difficulty  VARCHAR(20),
    starter_code TEXT,
    test_cases  JSONB,
    solution    TEXT,
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- CODE SUBMISSIONS
CREATE TABLE code_submissions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    problem_id  UUID REFERENCES coding_problems(id),
    language    VARCHAR(50),
    code        TEXT,
    score       INTEGER,
    test_results JSONB,
    ai_feedback TEXT,
    submitted_at TIMESTAMP DEFAULT NOW()
);

-- INTERVIEW SESSIONS
CREATE TABLE interview_sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    role_target VARCHAR(255),
    status      VARCHAR(50) DEFAULT 'active',
    avg_score   INTEGER,
    messages    JSONB DEFAULT '[]',
    question_scores JSONB DEFAULT '[]',
    started_at  TIMESTAMP DEFAULT NOW(),
    ended_at    TIMESTAMP
);

-- JOBS
CREATE TABLE jobs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    posted_by       UUID REFERENCES users(id),
    title           VARCHAR(255) NOT NULL,
    company         VARCHAR(255) NOT NULL,
    description     TEXT,
    required_skills TEXT[],
    salary_range    VARCHAR(100),
    location        VARCHAR(255),
    status          VARCHAR(50) DEFAULT 'active',
    applicant_count INTEGER DEFAULT 0,
    posted_at       TIMESTAMP DEFAULT NOW()
);

-- JOB APPLICATIONS
CREATE TABLE job_applications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      UUID REFERENCES jobs(id),
    user_id     UUID REFERENCES users(id),
    status      VARCHAR(50) DEFAULT 'pending',
    applied_at  TIMESTAMP DEFAULT NOW(),
    UNIQUE(job_id, user_id)
);

-- FINAL SCORES (Meta ML output)
CREATE TABLE final_scores (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    aptitude_score  INTEGER,
    coding_score    INTEGER,
    interview_score INTEGER,
    profile_score   INTEGER,
    final_score     INTEGER,
    percentile      INTEGER,
    shap_values     JSONB,
    computed_at     TIMESTAMP DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_users_email          ON users(email);
CREATE INDEX idx_aptitude_user        ON aptitude_results(user_id);
CREATE INDEX idx_code_user            ON code_submissions(user_id);
CREATE INDEX idx_interview_user       ON interview_sessions(user_id);
CREATE INDEX idx_final_scores_user    ON final_scores(user_id);
CREATE INDEX idx_jobs_status          ON jobs(status);
CREATE INDEX idx_applications_user    ON job_applications(user_id);

-- SEED DATA
INSERT INTO aptitude_questions (question, options, answer_idx, difficulty, category) VALUES
('If a train travels 360 km in 4 hours, what is its speed?', ARRAY['80 km/h','90 km/h','100 km/h','70 km/h'], 1, 'easy', 'quantitative'),
('What is 15% of 240?', ARRAY['34','36','38','32'], 1, 'easy', 'quantitative'),
('Find next: 2, 6, 12, 20, 30, ?', ARRAY['40','42','44','38'], 1, 'medium', 'logical'),
('A shopkeeper sold goods for ₹1200 at 20% profit. Find cost price.', ARRAY['₹900','₹960','₹1000','₹1080'], 2, 'medium', 'quantitative'),
('If APPLE=50, MANGO=48, then BANANA=?', ARRAY['44','46','48','52'], 1, 'hard', 'verbal');

INSERT INTO coding_problems (title, description, difficulty, starter_code, test_cases) VALUES
('Two Sum', 'Given an array and target, return indices of two numbers that add up to target.', 'Easy',
 'def two_sum(nums, target):\n    pass',
 '[{"input":{"nums":[2,7,11,15],"target":9},"expected":[0,1]},{"input":{"nums":[3,2,4],"target":6},"expected":[1,2]}]'),
('Is Palindrome', 'Check whether a string is a palindrome.', 'Easy',
 'def is_palindrome(s):\n    pass',
 '[{"input":"racecar","expected":true},{"input":"hello","expected":false}]'),
('Binary Search', 'Implement binary search on a sorted array.', 'Medium',
 'def binary_search(arr, target):\n    pass',
 '[{"input":{"arr":[1,3,5,7,9],"target":5},"expected":2}]');

COMMENT ON TABLE users IS 'All platform users with role-based access';
COMMENT ON TABLE candidate_profiles IS 'Detailed candidate profile with SBERT embeddings';
COMMENT ON TABLE final_scores IS 'Meta ML model output with SHAP explainability values';
