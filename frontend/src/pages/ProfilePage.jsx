import React from "react";
import { Award, Mail, Building2, Calendar, Clock, Trophy } from "lucide-react";
import { getLikelihoodBadgeClass, getRiskBadgeClass } from "../utils";

export default function ProfilePage({
  students,
  selectedStudentId,
  onSelectStudent,
  onNavigate,
}) {
  const active =
    students.find((s) => s.student_id === selectedStudentId) || students[0];

  const ranked = [...students].sort(
    (a, b) => b.completion_percentage - a.completion_percentage
  );

  if (!active) {
    return <div className="loading-state">No student profiles found.</div>;
  }

  const initials = active.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      {/* Profile Summary Card */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              className="avatar-circle"
              style={{ width: "64px", height: "64px", fontSize: "22px" }}
            >
              {initials}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "20px", fontWeight: 800 }}>{active.name}</h3>
                <span className="badge badge-purple">{active.student_id}</span>
                <span className={getRiskBadgeClass(active.risk_level)}>
                  {active.risk_level}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "16px",
                  fontSize: "13px",
                  color: "#475569",
                  marginTop: "6px",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                  <Mail size={14} /> {active.email}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                  <Building2 size={14} /> {active.department}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                  <Calendar size={14} /> Started {active.start_date}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                  <Clock size={14} /> {active.total_hours_spent}h logged
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              className="btn btn-secondary"
              onClick={() => onNavigate("progress")}
            >
              Manage Tasks
            </button>
            <button
              className="btn btn-primary"
              onClick={() => onNavigate("reports")}
            >
              View PDF Report
            </button>
          </div>
        </div>
      </div>

      {/* Student Performance Comparison Leaderboard */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Student Performance Comparison</h3>
            <p className="card-subtitle">
              Cohort ranking by completion percentage, effort hours, and AI completion likelihood
            </p>
          </div>
          <Trophy size={20} color="#f59e0b" />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Intern</th>
                <th>Department</th>
                <th>Completed</th>
                <th style={{ minWidth: "170px" }}>Progress</th>
                <th>Hours</th>
                <th>AI Prediction</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((s, idx) => {
                const isSelected = s.student_id === active.student_id;
                return (
                  <tr
                    key={s.student_id}
                    onClick={() => onSelectStudent(s.student_id)}
                    style={{
                      cursor: "pointer",
                      background: isSelected ? "#eef2ff" : undefined,
                    }}
                  >
                    <td>
                      <strong style={{ color: idx < 3 ? "#4f46e5" : "#475569" }}>
                        #{idx + 1}
                      </strong>
                    </td>
                    <td>
                      <strong>{s.name}</strong>{" "}
                      <span style={{ fontSize: "11.5px", color: "#64748b" }}>
                        ({s.student_id})
                      </span>
                    </td>
                    <td>{s.department}</td>
                    <td>
                      {s.completed_tasks} / {s.total_tasks}
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div className="progress-track" style={{ flex: 1 }}>
                          <div
                            className={`progress-fill ${
                              s.completion_percentage === 100 ? "success" : ""
                            }`}
                            style={{ width: `${s.completion_percentage}%` }}
                          />
                        </div>
                        <strong style={{ fontSize: "12px", minWidth: "40px" }}>
                          {s.completion_percentage}%
                        </strong>
                      </div>
                    </td>
                    <td>{s.total_hours_spent}h</td>
                    <td>
                      <span className={getLikelihoodBadgeClass(s.prediction_likelihood)}>
                        {s.prediction_likelihood} ({s.prediction_percentage}%)
                      </span>
                    </td>
                    <td>
                      <span className={getRiskBadgeClass(s.risk_level)}>
                        {s.risk_level}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
