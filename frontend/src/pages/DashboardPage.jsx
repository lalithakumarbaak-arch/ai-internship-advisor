import React from "react";
import {
  Users,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  UserPlus,
  MessageSquareText,
  FileDown,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  OverallProgressDonut,
  TaskCompletionBarChart,
  StudentPerformanceChart,
} from "../components/Charts";
import { getStatusBadgeClass, getRiskBadgeClass } from "../utils";

export default function DashboardPage({
  dashboard,
  activeStudentId,
  onNavigate,
  onOpenAddStudent,
  onSelectStudent,
  onDownloadPdf,
}) {
  if (!dashboard) {
    return <div className="loading-state">Loading dashboard analytics...</div>;
  }

  const kpis = [
    {
      label: "Total Students",
      value: dashboard.total_students,
      foot: "Active cohort interns",
      icon: Users,
      bg: "#eff6ff",
      color: "#2563eb",
    },
    {
      label: "Total Internship Tasks",
      value: dashboard.total_tasks,
      foot: "10 modules per student",
      icon: Layers,
      bg: "#f5f3ff",
      color: "#7c3aed",
    },
    {
      label: "Completed Tasks",
      value: dashboard.completed_tasks,
      foot: `${dashboard.review_tasks} awaiting review`,
      icon: CheckCircle2,
      bg: "#ecfdf5",
      color: "#10b981",
    },
    {
      label: "Pending Tasks",
      value: dashboard.pending_tasks,
      foot: `${dashboard.in_progress_tasks} in progress`,
      icon: Clock,
      bg: "#fffbeb",
      color: "#f59e0b",
    },
    {
      label: "Students At Risk",
      value: dashboard.students_at_risk,
      foot: "High + Medium risk",
      icon: AlertTriangle,
      bg: "#fef2f2",
      color: "#ef4444",
    },
    {
      label: "Avg Completion",
      value: `${dashboard.average_completion_percentage}%`,
      foot: "Cohort completion rate",
      icon: TrendingUp,
      bg: "#eef2ff",
      color: "#4f46e5",
    },
  ];

  const atRiskStudents = (dashboard.risk_assessments || []).filter(
    (r) => r.risk_level !== "Low Risk"
  );

  return (
    <div>
      {/* Hero Banner & Quick Actions */}
      <div className="hero-banner">
        <div>
          <h3>AI Internship Completion Advisor</h3>
          <p>
            Predictive analytics, NLTK-powered student mentoring, and proactive
            risk detection for Data Alcott Systems interns.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <button
            className="btn"
            style={{ background: "#ffffff", color: "#4f46e5" }}
            onClick={onOpenAddStudent}
          >
            <UserPlus size={16} /> Add Student
          </button>
          <button
            className="btn"
            style={{
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
            onClick={() => onNavigate("chatbot")}
          >
            <MessageSquareText size={16} /> Ask AI Advisor
          </button>
          <button
            className="btn"
            style={{
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
            onClick={() => onDownloadPdf(activeStudentId)}
          >
            <FileDown size={16} /> Export PDF Report
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">{item.label}</span>
                <div
                  className="kpi-icon"
                  style={{ backgroundColor: item.bg, color: item.color }}
                >
                  <Icon size={18} />
                </div>
              </div>
              <div className="kpi-value">{item.value}</div>
              <div className="kpi-foot">{item.foot}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid-2" style={{ marginBottom: "20px" }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Overall Internship Progress</h3>
              <p className="card-subtitle">
                Task distribution across Completed, Review, In Progress &amp; Not Started
              </p>
            </div>
            <button
              className="btn btn-sm btn-soft"
              onClick={() => onNavigate("progress")}
            >
              Update Tasks <ArrowRight size={14} />
            </button>
          </div>
          <OverallProgressDonut
            breakdown={dashboard.status_breakdown}
            avgCompletion={dashboard.average_completion_percentage}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Student Performance vs Schedule</h3>
              <p className="card-subtitle">
                Click any intern to inspect their timeline and AI recommendations
              </p>
            </div>
            <button
              className="btn btn-sm btn-soft"
              onClick={() => onNavigate("prediction-risk")}
            >
              Risk Matrix <ArrowRight size={14} />
            </button>
          </div>
          <StudentPerformanceChart
            students={dashboard.student_performance_chart}
            onSelectStudent={(id) => {
              onSelectStudent(id);
              onNavigate("progress");
            }}
          />
        </div>
      </div>

      <div className="grid-sidebar-split">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Task Completion Across 10 Core Modules</h3>
              <p className="card-subtitle">
                Cohort completion rate per internship deliverable
              </p>
            </div>
          </div>
          <TaskCompletionBarChart tasks={dashboard.task_completion_chart} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* At-Risk Quick Spotlight */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Students Requiring Attention</h3>
                <p className="card-subtitle">Early warning risk identification</p>
              </div>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => onNavigate("prediction-risk")}
              >
                View All
              </button>
            </div>
            {atRiskStudents.length === 0 ? (
              <div className="alert alert-success" style={{ marginBottom: 0 }}>
                <Sparkles size={16} />
                <span>All students are currently Low Risk and on track!</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {atRiskStudents.slice(0, 4).map((r) => (
                  <div
                    key={r.student_id}
                    onClick={() => {
                      onSelectStudent(r.student_id);
                      onNavigate("recommendations");
                    }}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "11px",
                      border: "1px solid #e2e8f0",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: "13px" }}>
                        {r.student_name}{" "}
                        <span style={{ color: "#64748b", fontWeight: 500 }}>
                          ({r.student_id})
                        </span>
                      </strong>
                      <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                        {r.completion_percentage}% done • {r.remaining_tasks} tasks left
                      </div>
                    </div>
                    <span className={getRiskBadgeClass(r.risk_level)}>
                      {r.risk_level}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activities */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent Student Activities</h3>
                <p className="card-subtitle">Latest task updates &amp; submissions</p>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {(dashboard.recent_activities || []).slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "10px",
                    paddingBottom: "9px",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 600 }}>
                      {act.student_name}
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569" }}>
                      Task {act.task_number}: {act.task_name}
                    </div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                      {act.updated_at} • {act.hours_spent}h logged
                    </div>
                  </div>
                  <span className={getStatusBadgeClass(act.status)}>
                    {act.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
