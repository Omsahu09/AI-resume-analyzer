const HISTORY_KEY = "ai-resume-analyzer-history";

export function loadLocalHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch (_error) {
    return [];
  }
}

export function saveLocalAnalysis(analysis) {
  const history = loadLocalHistory();
  const nextHistory = [analysis, ...history.filter((item) => item.id !== analysis.id)].slice(0, 15);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  return nextHistory;
}

export function replaceLocalHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 15)));
}
