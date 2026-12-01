const API_BASE = "/api";

async function request(path, options = {}) {
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(`${API_BASE}${path}`, config);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (data && (data.error || (data.errors && data.errors[0]))) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  getDashboard: () => request("/dashboard"),
  getNotifications: () => request("/notifications"),
  getStudents: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.department && params.department !== "all") {
      query.set("department", params.department);
    }
    const qs = query.toString();
    return request(`/students${qs ? `?${qs}` : ""}`);
  },
  getStudentDetail: (id) => request(`/students/${encodeURIComponent(id)}`),
  createStudent: (payload) =>
    request("/students", { method: "POST", body: JSON.stringify(payload) }),
  updateStudent: (id, payload) =>
    request(`/students/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getProgress: (studentId) =>
    request(`/progress/${encodeURIComponent(studentId)}`),
  updateTask: (taskId, payload) =>
    request(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getPrediction: (studentId) =>
    request(`/prediction/${encodeURIComponent(studentId)}`),
  getAllPredictions: () => request("/predictions"),
  getRisk: (studentId) => request(`/risk/${encodeURIComponent(studentId)}`),
  getAllRisks: () => request("/risk"),
  getRecommendations: (studentId) =>
    request(`/recommendations/${encodeURIComponent(studentId)}`),
  getTimeline: (studentId) =>
    request(`/timeline/${encodeURIComponent(studentId)}`),
  sendChat: (studentId, message) =>
    request("/chat", {
      method: "POST",
      body: JSON.stringify({ student_id: studentId, message }),
    }),
  getReportData: (studentId) =>
    request(`/report/${encodeURIComponent(studentId)}`),
  downloadReportPdf: async (studentId) => {
    const response = await fetch(
      `${API_BASE}/report/${encodeURIComponent(studentId)}?format=pdf`
    );
    if (!response.ok) {
      throw new Error("Failed to generate PDF report.");
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Internship_Report_${studentId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
