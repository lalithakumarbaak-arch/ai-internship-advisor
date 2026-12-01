import React, { useEffect, useState } from "react";
import {
  Sparkles,
  BookOpen,
  BellRing,
  ArrowRight,
  Award,
  FileDown,
} from "lucide-react";
import { api } from "../api";

export default function RecommendationsPage({
  studentId,
  onNavigate,
  onDownloadPdf,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.getRecommendations(studentId);
        if (active) {
          setData(res);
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

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="loading-state">Generating personalized guidance...</div>;

  return (
    <div>
      {/* Motivational Hero Banner */}
      <div className="hero-banner">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <Award size={20} />
            <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {data.progress_tier} • {data.completion_percentage}% Completed
            </span>
          </div>
          <h3>{data.headline}</h3>
          <p>{data.motivational_message}</p>
        </div>

        {data.completion_percentage >= 100 ? (
          <button
            className="btn"
            style={{ background: "#ffffff", color: "#4f46e5" }}
            onClick={() => onDownloadPdf(studentId)}
          >
            <FileDown size={16} /> Download Certificate Report
          </button>
        ) : (
          <button
            className="btn"
            style={{ background: "#ffffff", color: "#4f46e5" }}
            onClick={() => onNavigate("progress")}
          >
            Go to Task Tracker <ArrowRight size={16} />
          </button>
        )}
      </div>

      {/* Daily Reminders & Next Priority Task */}
      <div className="grid-2" style={{ marginBottom: "20px" }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Daily Task Reminders</h3>
              <p className="card-subtitle">Automated check-ins for {data.student_name}</p>
            </div>
            <BellRing size={20} color="#4f46e5" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {data.daily_reminders.map((rem, idx) => (
              <div
                key={idx}
                style={{
                  padding: "11px 14px",
                  borderRadius: "11px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  fontSize: "13px",
                  color: "#1e293b",
                }}
              >
                {rem}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Next Priority Milestone</h3>
              <p className="card-subtitle">Recommended task to work on today</p>
            </div>
            <Sparkles size={20} color="#7c3aed" />
          </div>
          {data.next_recommended_task ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "var(--brand-soft)",
                border: "1px solid #ddd6fe",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#6d28d9" }}>
                TASK #{data.next_recommended_task.task_number} •{" "}
                {data.next_recommended_task.status.toUpperCase()}
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, margin: "6px 0" }}>
                {data.next_recommended_task.task_name}
              </div>
              <div style={{ fontSize: "13px", color: "#475569", marginBottom: "14px" }}>
                Estimated Effort: ~{data.next_recommended_task.estimated_hours} hours
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate("progress")}
              >
                Update Status in Tracker <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <div className="alert alert-success" style={{ marginBottom: 0 }}>
              All 10 tasks are completed! Proceed to Progress Reports to download your PDF.
            </div>
          )}
        </div>
      </div>

      {/* Personalized Action Plan */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Personalized Action Recommendations</h3>
            <p className="card-subtitle">
              Dynamically tailored to your {data.progress_tier} milestone stage
            </p>
          </div>
        </div>

        <div className="grid-3">
          {data.recommendations.map((rec, idx) => (
            <div
              key={idx}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "16px",
                background: "#ffffff",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                <span className="badge badge-purple">{rec.category}</span>
                <span
                  className={`badge ${
                    rec.priority === "High"
                      ? "badge-high-risk"
                      : rec.priority === "Medium"
                      ? "badge-medium-risk"
                      : "badge-completed"
                  }`}
                >
                  {rec.priority} Priority
                </span>
              </div>
              <h4 style={{ fontSize: "15px", fontWeight: 700, marginBottom: "6px" }}>
                {rec.title}
              </h4>
              <p style={{ fontSize: "13px", color: "#475569" }}>{rec.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Smart Learning Resources */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Smart Learning Resource Recommendations</h3>
            <p className="card-subtitle">
              Curated guides matched to your active and upcoming internship modules
            </p>
          </div>
          <BookOpen size={20} color="#2563eb" />
        </div>

        <div className="grid-2">
          {data.learning_resources.map((res, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                padding: "14px",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: "13.5px" }}>{res.title}</div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
                  For module: <strong>{res.for_task}</strong> ({res.task_status})
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <span className="badge badge-blue">{res.type}</span>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                  {res.duration}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
