import { cleanupFile } from "../utils/cleanupFile.js";
import { parseResumeFile } from "../utils/fileParser.js";
import { httpError } from "../utils/httpError.js";
import { runResumeAnalyzer } from "../services/pythonAnalyzer.js";
import {
  deleteSavedAnalysis,
  getSavedAnalysis,
  listSavedAnalyses,
  saveAnalysis
} from "../services/analysisStore.js";

function normalizeInput(value) {
  return String(value || "").trim();
}

export async function analyzeResume(req, res, next) {
  let uploadPath = req.file?.path;

  try {
    const jobDescription = normalizeInput(req.body.jobDescription);
    const targetRole = normalizeInput(req.body.targetRole) || "Not specified";
    const providedCandidateName = normalizeInput(req.body.candidateName);

    if (!jobDescription || jobDescription.length < 80) {
      throw httpError(400, "Paste a job description with at least 80 characters.");
    }

    const parsedResume = await parseResumeFile(req.file);
    const analyzerResult = await runResumeAnalyzer({
      resumeText: parsedResume.text,
      jobDescription,
      targetRole
    });

    const payload = {
      candidateName:
        providedCandidateName ||
        analyzerResult.contact?.name ||
        analyzerResult.candidateName ||
        "Unknown Candidate",
      targetRole,
      jobDescription,
      resumePreview: parsedResume.text.slice(0, 1500),
      contact: analyzerResult.contact || {},
      sections: analyzerResult.sections || {},
      extractedSkills: analyzerResult.extractedSkills || [],
      jobSkills: analyzerResult.jobSkills || [],
      matchedSkills: analyzerResult.matchedSkills || [],
      missingSkills: analyzerResult.missingSkills || [],
      score: analyzerResult.score,
      suggestions: analyzerResult.suggestions || [],
      keywordCoverage: analyzerResult.keywordCoverage || [],
      fileMeta: parsedResume.meta,
      analyzerMeta: analyzerResult.meta || {}
    };

    const saved = await saveAnalysis(payload);

    res.status(201).json({
      persisted: true,
      storage: "local-json",
      analysis: saved
    });
  } catch (error) {
    next(error);
  } finally {
    await cleanupFile(uploadPath);
  }
}

export async function listAnalyses(_req, res, next) {
  try {
    const analyses = await listSavedAnalyses();

    res.json({
      persisted: true,
      storage: "local-json",
      analyses
    });
  } catch (error) {
    next(error);
  }
}

export async function getAnalysis(req, res, next) {
  try {
    const analysis = await getSavedAnalysis(req.params.id);

    if (!analysis) {
      throw httpError(404, "Analysis not found.");
    }

    res.json({ analysis: toClientAnalysis(analysis) });
  } catch (error) {
    next(error);
  }
}

export async function deleteAnalysis(req, res, next) {
  try {
    const deleted = await deleteSavedAnalysis(req.params.id);

    if (!deleted) {
      throw httpError(404, "Analysis not found.");
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
