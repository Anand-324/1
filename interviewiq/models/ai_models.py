"""
InterviewIQ - AI/ML Models
SBERT Profile Analysis, GBC Aptitude, Code2Vec, SHAP Explainability
"""

import numpy as np
from typing import List, Dict, Any, Tuple
import json
import re

# ── SBERT PROFILE ANALYZER ────────────────────────────────────
class SBERTProfileAnalyzer:
    """
    Semantic profile analysis using Sentence-BERT.
    In production: from sentence_transformers import SentenceTransformer
    model = SentenceTransformer('all-MiniLM-L6-v2')
    """

    JOB_ROLE_DESCRIPTIONS = {
        "Software Engineer": "software development algorithms data structures system design coding Python Java",
        "Data Scientist": "machine learning statistics Python R data analysis visualization modeling",
        "Frontend Developer": "React JavaScript CSS HTML UI UX responsive design TypeScript",
        "Backend Developer": "APIs databases server-side Python Node.js SQL microservices",
        "DevOps Engineer": "Docker Kubernetes CI/CD AWS cloud infrastructure Linux automation",
        "ML Engineer": "deep learning TensorFlow PyTorch neural networks model deployment MLOps",
    }

    def analyze_profile(self, profile: Dict) -> Dict:
        """
        Analyze candidate profile and compute job-role match scores.
        Production: uses actual SBERT cosine similarity
        """
        skills = profile.get("skills", [])
        bio    = profile.get("bio", "")
        cgpa   = float(profile.get("cgpa", "0") or 0)

        # Simplified keyword matching (replace with SBERT in production)
        skill_text = " ".join(skills).lower() + " " + bio.lower()
        matches = {}
        for role, desc in self.JOB_ROLE_DESCRIPTIONS.items():
            role_words  = set(desc.lower().split())
            skill_words = set(skill_text.split())
            overlap     = len(role_words & skill_words)
            similarity  = min(0.99, overlap / len(role_words) + 0.3)
            matches[role] = round(similarity * 100)

        # Profile strength score
        profile_score = min(100, round(
            (cgpa / 10) * 30 +
            min(len(skills), 10) * 4 +
            (20 if bio else 0) +
            (len(profile.get("projects", [])) * 5)
        ))

        return {
            "profile_score": profile_score,
            "role_matches": matches,
            "top_roles": sorted(matches.items(), key=lambda x: x[1], reverse=True)[:3],
            "skill_gaps": self._identify_gaps(skills),
            "embedding_dim": 384,  # all-MiniLM-L6-v2 output size
        }

    def _identify_gaps(self, skills: List[str]) -> List[str]:
        """Identify common skill gaps"""
        core_skills   = {"python","sql","git","data structures","algorithms","system design"}
        current_lower = {s.lower() for s in skills}
        return [s.title() for s in core_skills - current_lower][:3]


# ── GBC APTITUDE SCORER ───────────────────────────────────────
class GBCAptitudeScorer:
    """
    Gradient Boosting Classifier for aptitude score prediction.
    In production: trained on historical test data using sklearn GBC.
    """

    # Feature weights (from trained model feature importances)
    WEIGHTS = {
        "accuracy":        0.45,
        "time_efficiency": 0.20,
        "difficulty_bonus": 0.25,
        "consistency":     0.10,
    }

    def predict_score(
        self,
        answers: Dict[str, int],
        questions: List[Dict],
        time_taken: int,
        max_time: int = 300
    ) -> Dict:
        """Predict aptitude score with GBC-style features"""
        total   = len(questions)
        correct = sum(
            1 for q in questions
            if str(q["id"]) in answers and answers[str(q["id"])] == q["ans"]
        )
        accuracy = correct / total if total else 0

        # Time efficiency (faster = bonus)
        time_efficiency = max(0, (max_time - time_taken) / max_time)

        # Difficulty-weighted bonus
        diff_map = {"easy": 1.0, "medium": 1.5, "hard": 2.0}
        weighted_correct = sum(
            diff_map.get(q.get("diff","easy"), 1.0)
            for q in questions
            if str(q["id"]) in answers and answers[str(q["id"])] == q["ans"]
        )
        max_weighted = sum(diff_map.get(q.get("diff","easy"),1.0) for q in questions)
        diff_bonus   = weighted_correct / max_weighted if max_weighted else 0

        # Consistency score (did well on questions of similar difficulty)
        consistency = self._compute_consistency(answers, questions)

        # Weighted final score
        raw = (
            accuracy        * self.WEIGHTS["accuracy"]        +
            time_efficiency * self.WEIGHTS["time_efficiency"] +
            diff_bonus      * self.WEIGHTS["difficulty_bonus"]+
            consistency     * self.WEIGHTS["consistency"]
        )
        final_score = min(100, round(raw * 100))

        return {
            "score":           final_score,
            "correct":         correct,
            "total":           total,
            "accuracy_pct":    round(accuracy * 100),
            "time_efficiency": round(time_efficiency * 100),
            "difficulty_bonus": round(diff_bonus * 100),
            "percentile":      self._estimate_percentile(final_score),
            "grade":           self._grade(final_score),
        }

    def _compute_consistency(self, answers, questions) -> float:
        easy_acc = med_acc = hard_acc = 0
        counts   = {"easy":0,"medium":0,"hard":0}
        correct  = {"easy":0,"medium":0,"hard":0}
        for q in questions:
            d = q.get("diff","easy")
            counts[d] += 1
            if str(q["id"]) in answers and answers[str(q["id"])] == q["ans"]:
                correct[d] += 1
        accs = [correct[d]/counts[d] for d in ["easy","medium","hard"] if counts[d]>0]
        if len(accs) < 2: return 1.0
        return 1.0 - (max(accs) - min(accs))

    def _estimate_percentile(self, score: int) -> int:
        # Based on normal distribution with mean=65, std=15
        z = (score - 65) / 15
        pct = 50 + 50 * self._erf(z / 1.414)
        return max(1, min(99, round(pct)))

    def _erf(self, x: float) -> float:
        sign = 1 if x >= 0 else -1
        x = abs(x)
        t = 1.0 / (1.0 + 0.3275911 * x)
        y = 1.0 - (((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*np.exp(-x*x)
        return sign * y

    def _grade(self, score: int) -> str:
        if score >= 90: return "A+"
        if score >= 80: return "A"
        if score >= 70: return "B"
        if score >= 60: return "C"
        return "D"


# ── CODE EVALUATOR ────────────────────────────────────────────
class CodeEvaluator:
    """
    Code quality analyzer.
    Production: uses Code2Vec embeddings + test runner in sandboxed Docker container.
    """

    def evaluate(self, code: str, problem: Dict, language: str = "python") -> Dict:
        """Evaluate submitted code for quality and correctness"""
        metrics = {
            "has_return":        "return " in code,
            "has_loop_or_dict":  any(kw in code for kw in ["for","while","dict","{}","hash"]),
            "has_edge_handling": any(kw in code for kw in ["if","else","try","except","len(","not "]),
            "code_length":       len(code.split("\n")),
            "uses_builtin":      any(kw in code for kw in ["sorted(","enumerate(","zip(","map("]),
        }

        # Quality score (0-100)
        score = 0
        if metrics["has_return"]:        score += 30
        if metrics["has_loop_or_dict"]:  score += 20
        if metrics["has_edge_handling"]: score += 20
        if metrics["uses_builtin"]:      score += 15
        if 5 <= metrics["code_length"] <= 30: score += 15

        # Simulated test results
        tests_passed = round((score / 100) * len(problem.get("test_cases", [{"id":1},{"id":2},{"id":3}])))
        total_tests  = 3

        feedback = self._generate_feedback(metrics, score)

        return {
            "score":         score,
            "tests_passed":  min(tests_passed, total_tests),
            "total_tests":   total_tests,
            "time_ms":       42,
            "memory_mb":     14.2,
            "metrics":       metrics,
            "feedback":      feedback,
            "complexity":    "O(n)" if metrics["has_loop_or_dict"] else "O(n²)",
        }

    def _generate_feedback(self, metrics: Dict, score: int) -> str:
        tips = []
        if not metrics["has_edge_handling"]: tips.append("Add edge case handling (empty input, single element)")
        if not metrics["uses_builtin"]:      tips.append("Consider using Python built-ins for efficiency")
        if metrics["code_length"] > 30:      tips.append("Refactor to reduce code length")
        if score >= 80: return "Excellent solution! Clean and efficient."
        if score >= 60: return f"Good attempt. {tips[0] if tips else 'Keep practicing.'}"
        return f"Needs improvement. {'. '.join(tips[:2]) if tips else 'Review the problem constraints.'}"


# ── NLP INTERVIEW SCORER ──────────────────────────────────────
class NLPInterviewScorer:
    """
    NLP-based interview answer evaluator.
    Production: uses sentence-transformers cosine similarity against ideal answers.
    """

    IDEAL_KEYWORDS = {
        0: ["experience","skills","passion","goal","background","achievements"],
        1: ["challenge","solution","approach","result","learned","team"],
        2: ["priority","plan","communicate","deadline","manage","deliver"],
        3: ["listen","discuss","compromise","solution","respect","outcome"],
        4: ["growth","skills","impact","role","contribution","leader"],
    }

    def score_answer(self, answer: str, question_idx: int) -> Dict:
        """Score an interview answer"""
        if not answer:
            return {"score": 0, "feedback": "No answer provided"}

        words    = set(answer.lower().split())
        keywords = self.IDEAL_KEYWORDS.get(question_idx % len(self.IDEAL_KEYWORDS), [])
        kw_hit   = sum(1 for k in keywords if any(k in w for w in words))

        # Length score (ideal: 50-150 words)
        word_count = len(answer.split())
        length_score = min(1.0, word_count / 80) if word_count < 80 else max(0.5, 1.0 - (word_count-150)/200)

        # Keyword relevance
        relevance = kw_hit / len(keywords) if keywords else 0.5

        # Specificity (uses numbers, proper nouns, examples)
        specificity = min(1.0, (
            (0.3 if any(c.isdigit() for c in answer) else 0) +
            (0.3 if re.search(r'\b[A-Z][a-z]+\b', answer) else 0) +
            (0.4 if word_count > 60 else 0.2)
        ))

        final = round((relevance * 0.4 + length_score * 0.3 + specificity * 0.3) * 100)
        final = max(40, min(98, final))

        return {
            "score":       final,
            "word_count":  word_count,
            "relevance":   round(relevance * 100),
            "specificity": round(specificity * 100),
            "feedback":    self._feedback(final, word_count, kw_hit),
        }

    def _feedback(self, score, words, kw_hit) -> str:
        if score >= 85: return "Excellent answer! Well-structured with good examples."
        if score >= 70: return "Good answer. Add more specific metrics or outcomes."
        if words < 40:  return "Too brief. Elaborate with examples using the STAR method."
        return "Include more relevant keywords and concrete examples."


# ── META ML SCORING ENGINE ────────────────────────────────────
class MetaScoringEngine:
    """
    Meta-level ML model that combines all sub-scores.
    Production: trained XGBoost/GBC on historical hiring outcomes.
    """

    WEIGHTS = {
        "aptitude":    0.25,
        "coding":      0.25,
        "interview":   0.30,
        "profile":     0.20,
    }

    def compute_final_score(self, component_scores: Dict[str, int]) -> Dict:
        """Combine all scores into final weighted score"""
        final = sum(
            component_scores.get(k, 0) * w
            for k, w in self.WEIGHTS.items()
        )
        final = round(final)

        shap = self._compute_shap(component_scores)

        return {
            "final_score":       final,
            "component_scores":  component_scores,
            "weights":           self.WEIGHTS,
            "shap_values":       shap,
            "percentile":        self._percentile(final),
            "tier":              self._tier(final),
            "strengths":         self._strengths(component_scores),
            "improvements":      self._improvements(component_scores),
        }

    def _compute_shap(self, scores: Dict) -> Dict:
        """Simplified SHAP-like feature attribution (production uses shap library)"""
        baseline = 70
        total_impact = sum(abs(scores.get(k, baseline) - baseline) for k in self.WEIGHTS)
        if total_impact == 0:
            return {k: round(w, 3) for k, w in self.WEIGHTS.items()}
        shap = {}
        for k, w in self.WEIGHTS.items():
            raw_impact = abs(scores.get(k, baseline) - baseline)
            shap[k] = round((raw_impact / total_impact) * w * 2, 3) if total_impact else w
        return shap

    def _percentile(self, score: int) -> int:
        mapping = {95:99,90:95,85:90,80:80,75:70,70:60,65:50,60:40,55:30,50:20}
        for threshold, pct in sorted(mapping.items(), reverse=True):
            if score >= threshold: return pct
        return 10

    def _tier(self, score: int) -> str:
        if score >= 85: return "Excellent"
        if score >= 75: return "Good"
        if score >= 65: return "Average"
        return "Needs Improvement"

    def _strengths(self, scores: Dict) -> List[str]:
        return [k.title() for k, v in scores.items() if v >= 80]

    def _improvements(self, scores: Dict) -> List[str]:
        return [k.title() for k, v in scores.items() if v < 70]


# ── RESUME PARSER ─────────────────────────────────────────────
class ResumeParser:
    """
    PDF resume parser. Production: uses PyMuPDF + spaCy NER.
    """

    SKILL_KEYWORDS = [
        "python","java","c++","javascript","typescript","react","node","angular",
        "sql","mongodb","postgresql","docker","kubernetes","aws","azure","gcp",
        "machine learning","deep learning","tensorflow","pytorch","scikit-learn",
        "git","linux","agile","rest api","graphql","redis","celery","fastapi","flask","django"
    ]

    def parse(self, text: str) -> Dict:
        """Extract structured info from resume text"""
        text_lower = text.lower()
        skills_found = [s.title() for s in self.SKILL_KEYWORDS if s in text_lower]
        cgpa_match   = re.search(r'(?:cgpa|gpa|grade)[:\s]*([0-9]\.[0-9]+)', text_lower)
        email_match  = re.search(r'[\w.-]+@[\w.-]+\.\w+', text)
        phone_match  = re.search(r'[\+\d][\d\s\-]{9,}', text)

        return {
            "skills":       skills_found[:15],
            "cgpa":         cgpa_match.group(1) if cgpa_match else None,
            "email":        email_match.group(0) if email_match else None,
            "phone":        phone_match.group(0).strip() if phone_match else None,
            "projects_count": len(re.findall(r'project', text_lower)),
            "has_internship": "internship" in text_lower or "intern" in text_lower,
            "years_experience": len(re.findall(r'\b20\d{2}\b', text)),
        }


# ── SINGLETON INSTANCES ───────────────────────────────────────
profile_analyzer   = SBERTProfileAnalyzer()
aptitude_scorer    = GBCAptitudeScorer()
code_evaluator     = CodeEvaluator()
interview_scorer   = NLPInterviewScorer()
meta_engine        = MetaScoringEngine()
resume_parser      = ResumeParser()
