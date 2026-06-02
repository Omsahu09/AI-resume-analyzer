export default function ScoreRing({ value = 0, label = "ATS Score" }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const background = `conic-gradient(#2563eb ${safeValue * 3.6}deg, #e5e7eb 0deg)`;

  return (
    <div className="score-ring" style={{ background }} aria-label={`${label}: ${safeValue}%`}>
      <div className="score-ring__inner">
        <strong>{Math.round(safeValue)}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
