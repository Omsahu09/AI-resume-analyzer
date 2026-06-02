# Project Report: AI Resume Analyzer

## Problem Statement

Students applying for placements often struggle to understand why their resume is rejected by applicant tracking systems. This project analyzes a candidate resume against a target job description and gives an ATS-style score, matched skills, missing skills, keyword coverage, and improvement suggestions.

## Objectives

- Automate resume parsing for PDF and DOCX files.
- Extract technical and soft skills using NLP keyword matching and text normalization.
- Compare resume content with job description requirements.
- Calculate a transparent ATS score instead of a black-box number.
- Store analysis records locally for future review.
- Provide a clean dashboard that can be demonstrated during placement interviews.

## Modules

### 1. Resume Upload Module

- Accepts PDF and DOCX files.
- Validates file size and extension.
- Extracts raw text using Node.js libraries.
- Deletes temporary files after processing.

### 2. NLP Analysis Module

- Detects candidate contact details.
- Extracts known skills from resume and job description.
- Computes matched and missing skills.
- Uses transformer embeddings when installed.
- Uses TF-IDF fallback for local reliability.

### 3. ATS Scoring Module

The final score is calculated from:

- Skill coverage: How many job skills appear in the resume.
- Keyword coverage: How many important job description words appear in the resume.
- Semantic similarity: How close the resume is to the job description.
- Formatting quality: Presence of sections such as education, experience, skills, and projects.
- Experience signal: Years of experience and project/internship indicators.

### 4. Suggestion Module

The analyzer recommends:

- Missing skills to add if genuinely known.
- Stronger action verbs.
- Quantified achievements.
- Better contact/link information.
- Missing resume sections.

### 5. Local Storage Module

The backend stores analysis history in a local JSON file:

- Candidate name and role.
- Resume text preview.
- Job description.
- Extracted skills.
- Matched and missing skills.
- Score breakdown.
- Suggestions.
- Created timestamp.

## Storage Schema

File: `server/data/analyses.json`

```text
candidateName: String
targetRole: String
jobDescription: String
resumePreview: String
contact: Object
extractedSkills: [String]
jobSkills: [String]
matchedSkills: [String]
missingSkills: [String]
score: Object
suggestions: [Object]
keywordCoverage: [Object]
sections: Object
createdAt: Date
updatedAt: Date
```

## System Architecture

```text
React UI
   |
   | multipart/form-data
   v
Express API
   |
   | parse PDF/DOCX
   v
Python NLP Analyzer
   |
   | JSON result
   v
Local JSON Storage + API Response
```

## Skills Demonstrated

- Full-stack development with React and Express.
- REST API design.
- File upload handling.
- PDF/DOCX text extraction.
- Python NLP integration.
- Transformer-based semantic similarity.
- Local storage design.
- Error handling and environment configuration.

## Future Scope

- Add login and user-specific history.
- Add resume section-level feedback.
- Generate a corrected resume summary.
- Add chart-based analytics for multiple job roles.
- Support LinkedIn profile import.
- Fine-tune a domain-specific model on resume and job-description pairs.
