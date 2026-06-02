import React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BriefcaseBusiness,
  FileText,
  FolderOpen,
  Loader2,
  Sparkles,
  UploadCloud
} from "lucide-react";
import { analyzeResume, fetchAnalyses, fetchAnalysis } from "./api.js";
import { loadLocalHistory, replaceLocalHistory, saveLocalAnalysis } from "./storage.js";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import HistoryPanel from "./components/HistoryPanel.jsx";
import MetricBar from "./components/MetricBar.jsx";
import ScoreRing from "./components/ScoreRing.jsx";
import SkillPills from "./components/SkillPills.jsx";
import SuggestionList from "./components/SuggestionList.jsx";

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function App() {
  const [resume, setResume] = useState(null);
  const [candidateName, setCandidateName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState(() => loadLocalHistory());
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistory() {
      setIsHistoryLoading(true);

      try {
        const saved = await fetchAnalyses();
        setHistory(saved);
        replaceLocalHistory(saved);
      } catch (_error) {
        setHistory(loadLocalHistory());
      } finally {
        setIsHistoryLoading(false);
      }
    }

    loadHistory();
  }, []);

  const score = analysis?.score || {};
  const fileLabel = useMemo(() => {
    if (!resume) {
      return "Choose PDF or DOCX";
    }

    return `${resume.name} (${Math.ceil(resume.size / 1024)} KB)`;
  }, [resume]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!resume) {
      setError("Upload a PDF or DOCX resume first.");
      return;
    }

    if (jobDescription.trim().length < 80) {
      setError("Paste a job description with at least 80 characters.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await analyzeResume({
        resume,
        jobDescription,
        targetRole,
        candidateName
      });
      setAnalysis(result.analysis);
      setHistory(saveLocalAnalysis(result.analysis));
    } catch (analysisError) {
      setError(getErrorMessage(analysisError));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleHistorySelect(item) {
    if (!item.id) {
      setAnalysis(item);
      return;
    }

    try {
      const saved = await fetchAnalysis(item.id);
      setAnalysis(saved);
    } catch (_error) {
      setAnalysis(item);
    }
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <header className="topbar">
          <div>
            <span className="eyebrow">
              <Sparkles size={16} />
              Placement Major Project
            </span>
            <h1>AI Resume Analyzer</h1>
          </div>
          <div className="status-chip">
            <Activity size={16} />
            Local JSON Storage
          </div>
        </header>

        <div className="layout">
          <form className="analyzer-form" onSubmit={handleSubmit}>
            <section className="panel form-panel">
              <div className="panel__header">
                <h2>Resume Input</h2>
                <UploadCloud size={18} />
              </div>

              <label className="file-drop">
                <input
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  type="file"
                  onChange={(event) => setResume(event.target.files?.[0] || null)}
                />
                <FolderOpen size={28} />
                <span>{fileLabel}</span>
              </label>

              <div className="field-grid">
                <label>
                  <span>Candidate Name</span>
                  <input
                    placeholder="Optional"
                    value={candidateName}
                    onChange={(event) => setCandidateName(event.target.value)}
                  />
                </label>
                <label>
                  <span>Target Role</span>
                  <input placeholder="e.g., Full Stack Developer Intern" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} />
                </label>
              </div>
            </section>

            <section className="panel form-panel">
              <div className="panel__header">
                <h2>Job Description</h2>
                <BriefcaseBusiness size={18} />
              </div>
              <textarea 
                placeholder="Paste the job description here (minimum 80 characters required)..."
                value={jobDescription} 
                onChange={(event) => setJobDescription(event.target.value)} 
              />

              {error ? <p className="error-box">{error}</p> : null}

              <button className="primary-button" disabled={isLoading} type="submit">
                {isLoading ? <Loader2 className="spin" size={18} /> : <FileText size={18} />}
                {isLoading ? "Analyzing..." : "Analyze Resume"}
              </button>
            </section>
          </form>

          <ErrorBoundary>
            <section className="results">
              <section className="score-panel">
                <ScoreRing value={score.overall || 0} />
                <div className="score-copy">
                  <span>{analysis?.candidateName || "No resume analyzed"}</span>
                  <h2>{analysis?.targetRole || targetRole}</h2>
                  <p>
                    {analysis
                      ? `Semantic method: ${analysis.analyzerMeta?.semanticMethod || "available after analysis"}`
                      : "Upload a resume and compare it with the job description."}
                  </p>
                </div>
              </section>

              <section className="metrics-panel">
                <MetricBar label="Skill Match" value={score.skills} />
                <MetricBar label="Keyword Coverage" value={score.keywords} />
                <MetricBar label="Semantic Similarity" value={score.semantic} />
                <MetricBar label="ATS Formatting" value={score.formatting} />
                <MetricBar label="Experience Signal" value={score.experience} />
              </section>

              <div className="skill-grid">
                <SkillPills title="Matched Skills" skills={analysis?.matchedSkills || []} tone="success" />
                <SkillPills
                  title="Missing Skills"
                  skills={analysis?.missingSkills || []}
                  tone="warning"
                  empty="No missing skills found against the current job description."
                />
              </div>

              <SuggestionList suggestions={analysis?.suggestions || []} />
            </section>
          </ErrorBoundary>

          <HistoryPanel analyses={history} onSelect={handleHistorySelect} />
        </div>

        {isHistoryLoading ? <p className="sync-note">Loading saved local history...</p> : null}
      </section>
    </main>
  );
}
