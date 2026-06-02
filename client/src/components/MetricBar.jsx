export default function MetricBar({ label, value }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className="metric">
      <div className="metric__header">
        <span>{label}</span>
        <strong>{Math.round(safeValue)}%</strong>
      </div>
      <div className="metric__track">
        <span style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}
