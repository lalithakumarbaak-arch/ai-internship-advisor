import React, { useEffect, useState } from "react";
import { FileDown, FileText, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../api";
import {
  getLikelihoodBadgeClass,
  getRiskBadgeClass,
  getStatusBadgeClass,
} from "../utils";

export default function ReportsPage({ studentId, onDownloadPdf }) {
  const [report, setReport] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.getReportData(studentId);
        if (active) {
          setReport(res);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    if (studentId) load();
    return () => {
      active = false;
    };
  }, [studentId]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownloadPdf(studentId);
    } finally {
      setDownloading(false);
    }
  };

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!report) return <div className="loading-state">Preparing individual student report...</div>;

  const { student, tasks, prediction, risk_assessment, recommendations, timeline } = report;

  return (
    <div>
      {/* Header Banner */}
      <div className="hero-banner">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <FileText size={19} />
            <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase" }}>
              Official Internship Evaluation Report
            </span>
          </div>
          <h3>
            {student.name} ({student.student_id})
          </h3>
          <p>
            {report.organization} • Generated {report.generated_at}
          </p>
        </div>

        <button
          className="btn"
          style={{ background: "#ffffff", color: "#4f46e5" }}
          onClick={handleDownload}
          disabled={downloading}
        >
          <FileDown size={17} />
          {downloading ? "Generating PDF..." : "Download PDF Report"}
        </button>
      </div>

      {/* Overview & AI Summary */}
      <div className="grid-2" style={{ marginBottom: "20px" }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: "12px" }}>
            Student Details &amp; Progress
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "13px" }}>
            <div>
              <span style={{ color: "#64748b" }}>Email:</span>
              <div><strong>{student.email}</strong></div>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Department:</span>
              <div><strong>{student.department}</strong></div>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Start Date:</span>
              <div><strong>{student.start_date}</strong></div>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Target End Date:</span>
              <div><strong>{student.target_end_date}</strong></div>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Completed Tasks:</span>
              <div><strong>{student.completed_tasks} / {student.total_tasks}</strong></div>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Pending Tasks:</span>
              <div><strong>{student.pending_tasks}</strong> ({student.total_hours_spent}h logged)</div>
            </div>
          </div>

          <div style={{ marginTop: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
              <span>Overall Completion Percentage</span>
              <span>{student.completion_percentage}%</span>
            </div>
            <div className="progress-track" style={{ height: "11px" }}>
              <div
                className="progress-fill"
                style={{ width: `${student.completion_percentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: "12px" }}>
            AI Prediction &amp; Risk Summary
          </h3>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "12px" }}>
            <span className={getLikelihoodBadgeClass(prediction.likelihood)}>
              Prediction: {prediction.likelihood} ({prediction.prediction_percentage}%)
            </span>
            <span className={getRiskBadgeClass(risk_assessment.risk_level)}>
              {risk_assessment.risk_level} ({risk_assessment.risk_score}/100)
            </span>
          </div>
          <p style={{ fontSize: "12.5px", color: "#475569", marginBottom: "10px" }}>
            <strong>Model:</strong> {prediction.model_type}
          </p>
          <p style={{ fontSize: "12.5px", color: "#334155", marginBottom: "10px" }}>
            <strong>Risk Rationale:</strong> {risk_assessment.reason}
          </p>
          <p style={{ fontSize: "12.5px", color: "#4f46e5", fontWeight: 600 }}>
            {recommendations.motivational_message}
          </p>
        </div>
      </div>

      {/* Task Details Table */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Internship Tasks Breakdown</h3>
            <p className="card-subtitle">
              Completed: {report.completed_tasks_list.length} • Pending:{" "}
              {report.pending_tasks_list.length}
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Module Name</th>
                <th>Category</th>
                <th>Status</th>
                <th>Hours Logged</th>
                <th>Updated</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.task_number}</td>
                  <td><strong>{t.task_name}</strong></td>
                  <td>{t.category}</td>
                  <td>
                    <span className={getStatusBadgeClass(t.status)}>{t.status}</span>
                  </td>
                  <td>{t.hours_spent}h</td>
                  <td>{t.updated_at}</td>
                  <td style={{ color: "#64748b", fontSize: "12px" }}>{t.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommendations & Schedule */}
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: "12px" }}>
            Personalized Recommendations
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {recommendations.recommendations.map((rec, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                <CheckCircle2 size={16} color="#4f46e5" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <strong style={{ fontSize: "13px" }}>{rec.title}</strong>
                  <div style={{ fontSize: "12px", color: "#475569" }}>{rec.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: "12px" }}>
            Daily Completion Schedule
          </h3>
          <p style={{ fontSize: "12.5px", color: "#475569", marginBottom: "12px" }}>
            {timeline.summary_note}
          </p>
          {timeline.upcoming_deadlines.length === 0 ? (
            <div className="alert alert-success" style={{ marginBottom: 0 }}>
              All tasks completed! Ready for final sign-off.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {timeline.upcoming_deadlines.slice(0, 6).map((u) => (
                <div
                  key={u.task_number}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12.5px",
                  }}
                >
                  <div>
                    <strong>{u.task_name}</strong>
                    <div style={{ fontSize: "11.5px", color: "#64748b" }}>{u.action}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="badge badge-purple">{u.target_date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
