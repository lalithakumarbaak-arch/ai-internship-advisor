import React, { useState } from "react";
import { Bell, Menu, AlertTriangle, CheckCircle2, Info } from "lucide-react";

const PAGE_TITLES = {
  dashboard: {
    title: "Executive Overview",
    subtitle: "Real-time cohort completion analytics, risk alerts & activity stream",
  },
  students: {
    title: "Student Management",
    subtitle: "Manage intern profiles, start dates, and individual task progression",
  },
  progress: {
    title: "Progress Tracking",
    subtitle: "Update task statuses, log effort hours, and monitor milestone completion",
  },
  "prediction-risk": {
    title: "AI Completion Prediction & Risk",
    subtitle: "Transparent predictive scoring and early risk intervention matrix",
  },
  recommendations: {
    title: "Personalized Recommendations",
    subtitle: "Tailored action guidance, reminders & smart learning resources",
  },
  chatbot: {
    title: "NLP Chat Assistant",
    subtitle: "NLTK-powered conversational advisor grounded in live student progress",
  },
  timeline: {
    title: "Timeline Planner",
    subtitle: "Daily target calculator, milestone deadlines & 14-day schedule view",
  },
  reports: {
    title: "Progress Reports",
    subtitle: "Comprehensive student evaluation summary with instant PDF export",
  },
  profile: {
    title: "Profile & Cohort Comparison",
    subtitle: "Active intern profile summary and peer performance benchmarking",
  },
};

export default function TopHeader({
  activePage,
  students,
  selectedStudentId,
  onSelectStudent,
  notifications,
  onOpenMobileMenu,
  onNavigate,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const meta = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;
  const activeStudent = students.find((s) => s.student_id === selectedStudentId);

  const initials = activeStudent
    ? activeStudent.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AI";

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={19} />
        </button>
        <div className="page-heading">
          <h2>{meta.title}</h2>
          <p>{meta.subtitle}</p>
        </div>
      </div>

      <div className="header-right">
        <div className="student-context-select">
          <label htmlFor="active-student-select">Active Intern:</label>
          <select
            id="active-student-select"
            value={selectedStudentId}
            onChange={(e) => onSelectStudent(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.student_id} value={s.student_id}>
                {s.student_id} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="notif-wrapper">
          <button
            className="icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="notif-badge">{notifications.length}</span>
            )}
          </button>

          {notifOpen && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <strong style={{ fontSize: "13.5px" }}>
                  Advisor Notifications ({notifications.length})
                </strong>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setNotifOpen(false)}
                >
                  Close
                </button>
              </div>
              {notifications.length === 0 ? (
                <p style={{ fontSize: "13px", color: "#64748b" }}>
                  All caught up! No urgent alerts.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="notif-item"
                    onClick={() => {
                      if (n.student_id) onSelectStudent(n.student_id);
                      onNavigate(n.type === "risk" ? "prediction-risk" : "progress");
                      setNotifOpen(false);
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "7px",
                        fontWeight: 600,
                        fontSize: "12.5px",
                        marginBottom: "3px",
                      }}
                    >
                      {n.severity === "high" ? (
                        <AlertTriangle size={14} color="#ef4444" />
                      ) : n.severity === "success" ? (
                        <CheckCircle2 size={14} color="#10b981" />
                      ) : (
                        <Info size={14} color="#3b82f6" />
                      )}
                      <span>{n.title}</span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569" }}>
                      {n.message}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <button
          className="profile-chip"
          onClick={() => onNavigate("profile")}
          title="View profile & peer comparison"
        >
          <div className="avatar-circle">{initials}</div>
          <div className="profile-chip-meta">
            <strong>{activeStudent ? activeStudent.name : "Select Student"}</strong>
            <span>
              {activeStudent
                ? `${activeStudent.completion_percentage}% Complete`
                : "No active intern"}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}
