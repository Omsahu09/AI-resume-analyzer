export default function SkillPills({ title, skills = [], tone = "neutral", empty = "No skills detected yet." }) {
  return (
    <section className="panel">
      <div className="panel__header">
        <h2>{title}</h2>
        <span>{skills.length}</span>
      </div>

      {skills.length ? (
        <div className="pill-list">
          {skills.map((skill) => (
            <span className={`pill pill--${tone}`} key={skill}>
              {skill}
            </span>
          ))}
        </div>
      ) : (
        <p className="empty-text">{empty}</p>
      )}
    </section>
  );
}
