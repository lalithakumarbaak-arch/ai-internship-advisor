import React, { useState } from "react";
import { Search, UserPlus, Eye, Edit3, X, Calendar, Mail, Building2 } from "lucide-react";
import { api } from "../api";
import {
  getLikelihoodBadgeClass,
  getRiskBadgeClass,
  getStatusBadgeClass,
} from "../utils";

export default function StudentsPage({
  students,
  onOpenAdd,
  onOpenEdit,
  onSelectStudent,
  onNavigate,
}) {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const departments = Array.from(new Set(students.map((s) => s.department)));

  const filtered = students.filter((s) => {
    const matchesSearch =
      !search.trim() ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.student_id.toLowerCase().includes(search.toLowerCase());
    const matchesDept =
      department === "all" || s.department === department;
    return matchesSearch && matchesDept;
  });

  const handleViewDetails = async (studentId) => {
    setLoadingDetail(true);
    try {
      const data = await api.getStudentDetail(studentId);
      setDetailData(data);
      onSelectStudent(studentId);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group" style={{ flex: 1 }}>
          <div style={{ position: "relative", minWidth: "260px", flex: "0 1 320px" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#64748b",
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: "36px" }}
              placeholder="Search by Student Name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: "210px" }}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={onOpenAdd}>
          <UserPlus size={16} /> Add New Student
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Enrolled Interns ({filtered.length})</h3>
            <p className="card-subtitle">
              Track internship start dates, task completion, AI likelihood &amp; risk levels
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name &amp; Email</th>
                <th>Department</th>
                <th>Start Date</th>
                <th>Tasks (Done / Total)</th>
                <th>Pending</th>
                <th style={{ minWidth: "150px" }}>Completion</th>
                <th>AI Prediction</th>
                <th>Risk</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: "center", padding: "32px", color: "#64748b" }}>
                    No students match your search filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.student_id}>
                    <td>
                      <strong>{s.student_id}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                        {s.email}
                      </div>
                    </td>
                    <td>{s.department}</td>
                    <td>{s.start_date}</td>
                    <td>
                      <strong>{s.completed_tasks}</strong> / {s.total_tasks}
                    </td>
                    <td>{s.pending_tasks}</td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          marginBottom: "4px",
                        }}
                      >
                        <span>{s.completion_percentage}%</span>
                        <span style={{ color: "#64748b", fontWeight: 500 }}>
                          {s.total_hours_spent}h
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${
                            s.completion_percentage >= 80
                              ? "success"
                              : s.completion_percentage < 35
                              ? "danger"
                              : ""
                          }`}
                          style={{ width: `${s.completion_percentage}%` }}
                        />
                      </div>
                    </td>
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
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          className="btn btn-sm btn-soft"
                          onClick={() => handleViewDetails(s.student_id)}
                          title="View Details"
                        >
                          <Eye size={14} /> View
                        </button>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => onOpenEdit(s)}
                          title="Edit Student"
                        >
                          <Edit3 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Student Detail Modal */}
      {(loadingDetail || detailData) && (
        <div className="modal-backdrop" onClick={() => setDetailData(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            {loadingDetail ? (
              <div className="loading-state">Loading student profile...</div>
            ) : (
              <>
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      {detailData.student.name} ({detailData.student.student_id})
                    </h3>
                    <p className="card-subtitle">
                      Individual Internship Progress &amp; Advisory Snapshot
                    </p>
                  </div>
                  <button
                    className="icon-btn"
                    onClick={() => setDetailData(null)}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid-3" style={{ marginBottom: "18px" }}>
                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "11.5px", color: "#64748b", display: "flex", alignItems: "center", gap: "6px" }}>
                      <Mail size={13} /> Contact &amp; Dept
                    </div>
                    <div style={{ fontWeight: 600, fontSize: "13px", marginTop: "6px" }}>
                      {detailData.student.email}
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", display: "flex", alignItems: "center", gap: "5px", marginTop: "4px" }}>
                      <Building2 size={13} /> {detailData.student.department}
                    </div>
                  </div>

                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "11.5px", color: "#64748b", display: "flex", alignItems: "center", gap: "6px" }}>
                      <Calendar size={13} /> Internship Timeline
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "13.5px", marginTop: "6px" }}>
                      {detailData.student.start_date} &rarr; {detailData.student.target_end_date}
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", marginTop: "4px" }}>
                      {detailData.student.days_remaining} day(s) remaining
                    </div>
                  </div>

                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                      AI Likelihood &amp; Risk
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
                      <span className={getLikelihoodBadgeClass(detailData.prediction.likelihood)}>
                        {detailData.prediction.likelihood} ({detailData.prediction.prediction_percentage}%)
                      </span>
                      <span className={getRiskBadgeClass(detailData.risk.risk_level)}>
                        {detailData.risk.risk_level}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>
                    <span>
                      Task Completion ({detailData.student.completed_tasks}/{detailData.student.total_tasks} Done,{" "}
                      {detailData.student.pending_tasks} Pending)
                    </span>
                    <span>{detailData.student.completion_percentage}%</span>
                  </div>
                  <div className="progress-track" style={{ height: "11px" }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${detailData.student.completion_percentage}%` }}
                    />
                  </div>
                </div>

                <div className="table-wrap" style={{ maxHeight: "280px", overflowY: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Task Name</th>
                        <th>Status</th>
                        <th>Hours</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailData.tasks.map((t) => (
                        <tr key={t.id}>
                          <td>{t.task_number}</td>
                          <td>
                            <strong>{t.task_name}</strong>
                          </td>
                          <td>
                            <span className={getStatusBadgeClass(t.status)}>
                              {t.status}
                            </span>
                          </td>
                          <td>{t.hours_spent}h</td>
                          <td>{t.updated_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setDetailData(null);
                      onNavigate("reports");
                    }}
                  >
                    Open Full Report
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setDetailData(null);
                      onNavigate("progress");
                    }}
                  >
                    Update Task Progress
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
