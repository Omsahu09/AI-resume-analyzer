#!/usr/bin/env python
"""Resume and job-description analyzer for the AI Resume Analyzer project.

The script reads JSON from stdin and writes JSON to stdout. It uses transformer
embeddings when a local model is available, otherwise it falls back to TF-IDF or
pure-Python lexical similarity.
"""

from __future__ import annotations

import json
import math
import os
import re
import statistics
import sys
from collections import Counter
from datetime import datetime, timezone
from typing import Any


STOPWORDS = {
    "a",
    "about",
    "above",
    "across",
    "after",
    "all",
    "also",
    "am",
    "an",
    "and",
    "any",
    "are",
    "as",
    "at",
    "be",
    "because",
    "been",
    "by",
    "can",
    "candidate",
    "company",
    "description",
    "do",
    "each",
    "for",
    "from",
    "has",
    "have",
    "in",
    "is",
    "it",
    "job",
    "more",
    "must",
    "need",
    "of",
    "on",
    "or",
    "our",
    "preferred",
    "required",
    "requirements",
    "responsibilities",
    "role",
    "should",
    "strong",
    "that",
    "the",
    "their",
    "this",
    "to",
    "using",
    "we",
    "will",
    "with",
    "work",
    "you",
}

ACTION_VERBS = {
    "achieved",
    "automated",
    "built",
    "created",
    "deployed",
    "designed",
    "developed",
    "improved",
    "implemented",
    "increased",
    "integrated",
    "led",
    "optimized",
    "reduced",
    "shipped",
}

SECTION_PATTERNS = {
    "summary": r"\b(summary|profile|objective|career objective)\b",
    "skills": r"\b(skills|technical skills|technologies)\b",
    "experience": r"\b(experience|work experience|employment|internship|internships)\b",
    "education": r"\b(education|academic|qualification|degree|bachelor|master)\b",
    "projects": r"\b(projects|project experience|academic projects)\b",
    "certifications": r"\b(certifications|certificates|licenses)\b",
    "achievements": r"\b(achievements|awards|accomplishments)\b",
}

SKILL_GROUPS = {
    "Programming": {
        "Python": ["python", "python3"],
        "Java": ["java", "core java"],
        "JavaScript": ["javascript", "js", "ecmascript"],
        "TypeScript": ["typescript", "ts"],
        "C": ["c programming", " c language"],
        "C++": ["c++", "cpp"],
        "C#": ["c#", "c sharp"],
        "Go": ["golang", "go language"],
        "PHP": ["php"],
        "Ruby": ["ruby"],
        "Swift": ["swift"],
        "Kotlin": ["kotlin"],
        "SQL": ["sql", "structured query language"],
    },
    "Frontend": {
        "HTML": ["html", "html5"],
        "CSS": ["css", "css3"],
        "React": ["react", "react.js", "reactjs"],
        "Redux": ["redux", "redux toolkit"],
        "Angular": ["angular"],
        "Vue": ["vue", "vue.js", "vuejs"],
        "Next.js": ["next.js", "nextjs", "next js"],
        "Tailwind CSS": ["tailwind", "tailwind css"],
        "Bootstrap": ["bootstrap"],
    },
    "Backend": {
        "Node.js": ["node.js", "nodejs", "node js"],
        "Express.js": ["express", "express.js", "expressjs"],
        "Django": ["django"],
        "Flask": ["flask"],
        "FastAPI": ["fastapi"],
        "Spring Boot": ["spring boot", "springboot"],
        "REST API": ["rest api", "restful", "rest services"],
        "GraphQL": ["graphql"],
        "Microservices": ["microservices", "microservice"],
    },
    "Database": {
        "MongoDB": ["mongodb", "mongo db"],
        "MySQL": ["mysql"],
        "PostgreSQL": ["postgresql", "postgres"],
        "SQLite": ["sqlite"],
        "Oracle": ["oracle database"],
        "Redis": ["redis"],
        "Firebase": ["firebase", "firestore"],
    },
    "AI and Data": {
        "Machine Learning": ["machine learning", "ml"],
        "Deep Learning": ["deep learning"],
        "NLP": ["nlp", "natural language processing"],
        "Transformers": ["transformers", "bert", "gpt", "llm", "large language model"],
        "TensorFlow": ["tensorflow"],
        "PyTorch": ["pytorch", "torch"],
        "Scikit-learn": ["scikit-learn", "sklearn"],
        "Pandas": ["pandas"],
        "NumPy": ["numpy"],
        "Data Analysis": ["data analysis", "analytics"],
        "Computer Vision": ["computer vision", "opencv"],
    },
    "Cloud and DevOps": {
        "AWS": ["aws", "amazon web services"],
        "Azure": ["azure"],
        "Google Cloud": ["gcp", "google cloud"],
        "Docker": ["docker"],
        "Kubernetes": ["kubernetes", "k8s"],
        "Git": ["git", "github", "gitlab"],
        "CI/CD": ["ci/cd", "continuous integration", "continuous deployment"],
        "Linux": ["linux", "ubuntu"],
        "Jenkins": ["jenkins"],
    },
    "Quality and Security": {
        "Testing": ["testing", "unit testing", "integration testing"],
        "Jest": ["jest"],
        "Cypress": ["cypress"],
        "Selenium": ["selenium"],
        "Cybersecurity": ["cybersecurity", "security"],
        "OAuth": ["oauth", "jwt", "json web token"],
    },
    "Professional": {
        "Problem Solving": ["problem solving", "analytical thinking"],
        "Communication": ["communication", "written communication"],
        "Leadership": ["leadership", "team lead"],
        "Agile": ["agile", "scrum"],
        "Collaboration": ["collaboration", "teamwork"],
    },
}


def normalize_text(text: str) -> str:
    text = text.replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clamp(value: float, minimum: float = 0.0, maximum: float = 100.0) -> float:
    return max(minimum, min(maximum, value))


def token_set(text: str) -> set[str]:
    return {
        token
        for token in re.findall(r"[a-z][a-z0-9+#.]{1,}", text.lower())
        if token not in STOPWORDS
    }


def phrase_present(text_lower: str, phrase: str) -> bool:
    phrase = phrase.lower().strip()
    if not phrase:
        return False

    if phrase.startswith(" ") or phrase.endswith(" "):
        return phrase.strip() in text_lower

    escaped = re.escape(phrase)
    pattern = rf"(?<![a-z0-9+#.]){escaped}(?![a-z0-9+#.])"
    return re.search(pattern, text_lower) is not None


def extract_skills(text: str) -> list[str]:
    text_lower = f" {text.lower()} "
    skills: list[str] = []

    for group in SKILL_GROUPS.values():
        for skill, variants in group.items():
            if any(phrase_present(text_lower, variant) for variant in variants):
                skills.append(skill)

    return sorted(set(skills))


def extract_contact(text: str) -> dict[str, Any]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)
    phone_match = re.search(r"(?:(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4})", text)
    links = sorted(set(re.findall(r"(?:https?://|www\.)[^\s,;]+|linkedin\.com/[^\s,;]+|github\.com/[^\s,;]+", text, re.I)))
    name = None

    for line in lines[:8]:
        clean = re.sub(r"[^A-Za-z .'-]", "", line).strip()
        words = clean.split()
        lower = clean.lower()
        looks_like_heading = lower in {"resume", "curriculum vitae", "cv"} or any(
            keyword in lower for keyword in ["email", "phone", "linkedin", "github"]
        )

        if 2 <= len(words) <= 4 and not looks_like_heading:
            name = " ".join(word.capitalize() for word in words)
            break

    return {
        "name": name,
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        "links": links,
    }


def detect_sections(text: str) -> dict[str, bool]:
    text_lower = text.lower()
    return {
        section: re.search(pattern, text_lower, re.I) is not None
        for section, pattern in SECTION_PATTERNS.items()
    }


def extract_keywords(text: str, max_keywords: int = 25) -> list[str]:
    text_lower = text.lower()

    def clean_keyword(keyword: str) -> str:
        parts = [part.strip(".+#") for part in keyword.split()]
        return " ".join(part for part in parts if part and part not in STOPWORDS).strip()

    try:
        from sklearn.feature_extraction.text import TfidfVectorizer

        vectorizer = TfidfVectorizer(
            stop_words=sorted(STOPWORDS),
            ngram_range=(1, 2),
            max_features=80,
            token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z0-9+#]*(?:\.[a-zA-Z0-9+#]+)?\b",
        )
        matrix = vectorizer.fit_transform([text_lower])
        scores = zip(vectorizer.get_feature_names_out(), matrix.toarray()[0])
        ranked = sorted(scores, key=lambda item: item[1], reverse=True)
        keywords = []

        for keyword, score in ranked:
            cleaned = clean_keyword(keyword)

            if score > 0 and cleaned and cleaned not in keywords:
                keywords.append(cleaned)

            if len(keywords) >= max_keywords:
                break

        return keywords
    except Exception:
        words = [
            word.strip(".+#")
            for word in re.findall(r"[a-z][a-z0-9+#.]{2,}", text_lower)
            if word.strip(".+#") not in STOPWORDS and len(word.strip(".+#")) > 2
        ]
        return [word for word, _count in Counter(words).most_common(max_keywords)]


def keyword_coverage(resume_text: str, job_description: str) -> tuple[list[dict[str, Any]], float]:
    resume_lower = resume_text.lower()
    keywords = extract_keywords(job_description)
    coverage = []

    for keyword in keywords:
        frequency = len(re.findall(rf"(?<![a-z0-9]){re.escape(keyword)}(?![a-z0-9])", resume_lower))
        coverage.append(
            {
                "keyword": keyword,
                "present": frequency > 0,
                "frequency": frequency,
            }
        )

    if not coverage:
        return [], 0.0

    present = sum(1 for item in coverage if item["present"])
    return coverage, round((present / len(coverage)) * 100, 2)


def lexical_similarity(left: str, right: str) -> tuple[float, str]:
    left_tokens = token_set(left)
    right_tokens = token_set(right)

    if not left_tokens or not right_tokens:
        return 0.0, "lexical"

    intersection = len(left_tokens.intersection(right_tokens))
    union = len(left_tokens.union(right_tokens))
    return round((intersection / union) * 100, 2), "lexical"


def tfidf_similarity(left: str, right: str) -> tuple[float, str]:
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=1500)
        matrix = vectorizer.fit_transform([left, right])
        score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return round(score * 100, 2), "tfidf"
    except Exception:
        return lexical_similarity(left, right)


def transformer_similarity(left: str, right: str) -> tuple[float, str] | None:
    model_name = os.environ.get("TRANSFORMER_MODEL", "sentence-transformers/all-MiniLM-L6-v2")

    try:
        import torch
        from transformers import AutoModel, AutoTokenizer

        tokenizer = AutoTokenizer.from_pretrained(model_name, local_files_only=True)
        model = AutoModel.from_pretrained(model_name, local_files_only=True)
        model.eval()

        def embed(text: str) -> Any:
            encoded = tokenizer(
                text[:6000],
                padding=True,
                truncation=True,
                max_length=512,
                return_tensors="pt",
            )
            with torch.no_grad():
                output = model(**encoded)
            token_embeddings = output.last_hidden_state
            mask = encoded["attention_mask"].unsqueeze(-1).expand(token_embeddings.size()).float()
            summed = torch.sum(token_embeddings * mask, dim=1)
            counts = torch.clamp(mask.sum(dim=1), min=1e-9)
            return summed / counts

        left_embedding = embed(left)
        right_embedding = embed(right)
        score = torch.nn.functional.cosine_similarity(left_embedding, right_embedding).item()
        return round(max(0.0, score) * 100, 2), "transformer"
    except Exception:
        return None


def semantic_similarity(left: str, right: str) -> tuple[float, str]:
    transformer_result = transformer_similarity(left, right)

    if transformer_result is not None:
        return transformer_result

    return tfidf_similarity(left, right)


def formatting_score(sections: dict[str, bool], contact: dict[str, Any]) -> float:
    expected_sections = ["summary", "skills", "experience", "education", "projects"]
    section_points = sum(1 for section in expected_sections if sections.get(section))
    contact_points = sum(
        [
            bool(contact.get("email")),
            bool(contact.get("phone")),
            bool(contact.get("links")),
        ]
    )

    return round(clamp((section_points / len(expected_sections)) * 70 + (contact_points / 3) * 30), 2)


def experience_score(text: str) -> float:
    text_lower = text.lower()
    year_mentions = [int(match) for match in re.findall(r"(\d{1,2})\+?\s*(?:years?|yrs?)", text_lower)]
    internships = len(re.findall(r"\bintern(?:ship)?\b", text_lower))
    projects = len(re.findall(r"\b(project|built|developed|implemented|deployed)\b", text_lower))
    metrics = len(re.findall(r"\b\d+(?:\.\d+)?\s*(?:%|percent|users?|clients?|requests?|seconds?|ms|hours?|days?)\b", text_lower))

    years_score = clamp((max(year_mentions) / 5) * 60, 0, 60) if year_mentions else 0
    internship_score = min(internships * 10, 20)
    project_score = min(projects * 4, 20)
    metric_bonus = min(metrics * 5, 15)

    return round(clamp(years_score + internship_score + project_score + metric_bonus), 2)


def detect_action_strength(text: str) -> float:
    words = token_set(text)
    count = len(words.intersection(ACTION_VERBS))
    return clamp(count * 12, 0, 100)


def build_suggestions(
    missing_skills: list[str],
    sections: dict[str, bool],
    contact: dict[str, Any],
    score: dict[str, float],
    resume_text: str,
    keyword_items: list[dict[str, Any]],
) -> list[dict[str, str]]:
    suggestions: list[dict[str, str]] = []

    if missing_skills:
        suggestions.append(
            {
                "title": "Add relevant missing skills",
                "detail": "The job description mentions "
                + ", ".join(missing_skills[:6])
                + ". Add only the skills you genuinely know, preferably inside project or experience bullets.",
                "category": "skills",
                "priority": "high",
            }
        )

    missing_sections = [section for section, present in sections.items() if section in {"skills", "experience", "education", "projects"} and not present]
    if missing_sections:
        suggestions.append(
            {
                "title": "Use standard ATS section headings",
                "detail": "Add clear headings for " + ", ".join(missing_sections) + " so ATS parsers can classify your resume correctly.",
                "category": "formatting",
                "priority": "high",
            }
        )

    if not contact.get("email") or not contact.get("phone"):
        suggestions.append(
            {
                "title": "Complete contact information",
                "detail": "Include a professional email address and phone number at the top of the resume.",
                "category": "formatting",
                "priority": "medium",
            }
        )

    if not contact.get("links"):
        suggestions.append(
            {
                "title": "Add portfolio links",
                "detail": "Add LinkedIn, GitHub, portfolio, or live project links so recruiters can verify your work quickly.",
                "category": "profile",
                "priority": "medium",
            }
        )

    if len(re.findall(r"\d", resume_text)) < 8:
        suggestions.append(
            {
                "title": "Quantify achievements",
                "detail": "Use numbers such as accuracy, users, response time, marks, rank, or percentage improvement in project and internship bullets.",
                "category": "impact",
                "priority": "high",
            }
        )

    if detect_action_strength(resume_text) < 35:
        suggestions.append(
            {
                "title": "Strengthen bullet points",
                "detail": "Start bullets with action verbs such as built, implemented, optimized, deployed, automated, or improved.",
                "category": "writing",
                "priority": "medium",
            }
        )

    missing_keywords = [item["keyword"] for item in keyword_items if not item["present"]]
    if score["keywords"] < 50 and missing_keywords:
        suggestions.append(
            {
                "title": "Mirror important job keywords",
                "detail": "Naturally include relevant terms from the job description, especially "
                + ", ".join(missing_keywords[:5])
                + ".",
                "category": "keywords",
                "priority": "medium",
            }
        )

    if score["semantic"] < 35:
        suggestions.append(
            {
                "title": "Align projects with the role",
                "detail": "Rewrite project summaries to emphasize responsibilities and outcomes that match the target job role.",
                "category": "role match",
                "priority": "medium",
            }
        )

    return suggestions[:8]


def infer_candidate_name(contact: dict[str, Any]) -> str:
    return contact.get("name") or "Unknown Candidate"


def analyze(payload: dict[str, Any]) -> dict[str, Any]:
    resume_text = normalize_text(str(payload.get("resumeText", "")))
    job_description = normalize_text(str(payload.get("jobDescription", "")))
    target_role = normalize_text(str(payload.get("targetRole", ""))) or "Not specified"

    if len(resume_text) < 80:
        raise ValueError("Resume text is too short to analyze.")

    if len(job_description) < 80:
        raise ValueError("Job description is too short to analyze.")

    resume_skills = extract_skills(resume_text)
    job_skills = extract_skills(job_description)
    matched_skills = sorted(set(resume_skills).intersection(job_skills))
    missing_skills = sorted(set(job_skills).difference(resume_skills))
    contact = extract_contact(resume_text)
    sections = detect_sections(resume_text)
    keyword_items, keyword_score = keyword_coverage(resume_text, job_description)
    semantic_score, semantic_method = semantic_similarity(resume_text, job_description)

    if job_skills:
        skill_score = round((len(matched_skills) / len(job_skills)) * 100, 2)
    else:
        resume_token_overlap, _method = lexical_similarity(resume_text, job_description)
        skill_score = resume_token_overlap

    section_score = formatting_score(sections, contact)
    exp_score = experience_score(resume_text)

    overall = round(
        clamp(
            skill_score * 0.35
            + keyword_score * 0.20
            + semantic_score * 0.20
            + section_score * 0.15
            + exp_score * 0.10
        ),
        2,
    )

    score = {
        "overall": overall,
        "skills": round(skill_score, 2),
        "keywords": round(keyword_score, 2),
        "semantic": round(semantic_score, 2),
        "formatting": round(section_score, 2),
        "experience": round(exp_score, 2),
    }

    resume_lengths = [len(sentence.split()) for sentence in re.split(r"[.!?\n]+", resume_text) if len(sentence.split()) > 3]
    avg_sentence_words = round(statistics.mean(resume_lengths), 2) if resume_lengths else 0

    return {
        "candidateName": infer_candidate_name(contact),
        "targetRole": target_role,
        "contact": contact,
        "sections": sections,
        "extractedSkills": resume_skills,
        "jobSkills": job_skills,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "keywordCoverage": keyword_items,
        "score": score,
        "suggestions": build_suggestions(missing_skills, sections, contact, score, resume_text, keyword_items),
        "meta": {
            "semanticMethod": semantic_method,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "resumeWordCount": len(re.findall(r"\w+", resume_text)),
            "jobWordCount": len(re.findall(r"\w+", job_description)),
            "averageSentenceWords": avg_sentence_words,
            "skillGroups": sorted(SKILL_GROUPS.keys()),
        },
    }


def main() -> int:
    try:
        payload = json.loads(sys.stdin.read() or "{}")
        result = analyze(payload)
        json.dump(result, sys.stdout)
        return 0
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
