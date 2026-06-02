import { AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";

const iconMap = {
  high: AlertTriangle,
  medium: Lightbulb,
  low: CheckCircle2
};

export default function SuggestionList({ suggestions = [] }) {
  return (
    <section className="panel suggestions">
      <div className="panel__header">
        <h2>Improvement Suggestions</h2>
        <span>{suggestions.length}</span>
      </div>

      {suggestions.length ? (
        <div className="suggestion-list">
          {suggestions.map((suggestion) => {
            const Icon = iconMap[suggestion.priority] || Lightbulb;

            return (
              <article className="suggestion" key={`${suggestion.title}-${suggestion.detail}`}>
                <div className={`suggestion__icon suggestion__icon--${suggestion.priority || "medium"}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <div className="suggestion__title">
                    <h3>{suggestion.title}</h3>
                    <span>{suggestion.category}</span>
                  </div>
                  <p>{suggestion.detail}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-text">Analyze a resume to receive targeted suggestions.</p>
      )}
    </section>
  );
}
