import { Clock3, ExternalLink } from "lucide-react";

function formatDate(value) {
  if (!value) {
    return "Just now";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export default function HistoryPanel({ analyses = [], onSelect }) {
  return (
    <aside className="history">
      <div className="history__header">
        <Clock3 size={18} />
        <h2>Saved Analyses</h2>
      </div>

      {analyses.length ? (
        <div className="history__list">
          {analyses.map((analysis) => (
            <button className="history-item" key={analysis.id || analysis.createdAt} onClick={() => onSelect(analysis)}>
              <span>
                <strong>{analysis.candidateName || "Unknown Candidate"}</strong>
                <small>{analysis.targetRole || "Not specified"}</small>
              </span>
              <span>
                <b>{Math.round(analysis.score?.overall || 0)}%</b>
                <small>{formatDate(analysis.createdAt)}</small>
              </span>
              <ExternalLink size={15} />
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-text">Your local analysis history will appear here.</p>
      )}
    </aside>
  );
}
