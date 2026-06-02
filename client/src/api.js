const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export async function analyzeResume({ resume, jobDescription, targetRole, candidateName }) {
  const formData = new FormData();
  formData.append("resume", resume);
  formData.append("jobDescription", jobDescription);
  formData.append("targetRole", targetRole || "");
  formData.append("candidateName", candidateName || "");

  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    body: formData
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Resume analysis failed.");
  }

  return data;
}

export async function fetchAnalyses() {
  const response = await fetch(`${API_BASE_URL}/analyses`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Could not load saved analyses.");
  }

  return data.analyses || [];
}

export async function fetchAnalysis(id) {
  const response = await fetch(`${API_BASE_URL}/analyses/${id}`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Could not load analysis.");
  }

  return data.analysis;
}
