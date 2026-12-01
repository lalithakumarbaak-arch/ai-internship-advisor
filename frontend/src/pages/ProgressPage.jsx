import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Save, Filter } from "lucide-react";
import { api } from "../api";
import { getStatusBadgeClass } from "../utils";

const STATUS_OPTIONS = ["Not Started", "In Progress", "Review", "Completed"];

export default function ProgressPage({
  studentId,
  onDataUpdated,
}) {
  const [progressData, setProgressData] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [savingTaskId, setSavingTaskId] = useState(null);
  const [draftEdits, setDraftEdits] = useState({});
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const loadProgress = async () => {
    if (!studentId) return;
    try {
      const res = await api.getProgress(studentId);
      setProgressData(res);
      const initialDrafts = {};
      res.tasks.forEach((t) => {
        initialDrafts[t.id] = {
          status: t.status,
          hours_spent: t.hours_spent,
          notes: t.notes || "",
        };
      });
      setDraftEdits(initialDrafts);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadProgress();
  }, [studentId]);

  const handleTaskUpdate = async (taskId, overrideStatus = null) => {
    const draft = draftEdits[taskId] || {};
    const payload = {
      status: overrideStatus || draft.status,
      hours_spent: Number(draft.hours_spent || 0),
      notes: draft.notes || "",
    };

    setSavingTaskId(taskId);
    setError("");
    try {
      await api.updateTask(taskId, payload);
      setToast("Task updated and completion percentage recalculated.");
      setTimeout(() => setToast(""), 2800);
      await loadProgress();
      if (onDataUpdated) await onDataUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTaskId(null);
    }
  };

  if (!progressData) {
    return <div className="loading-state">Loading student task tracker...</div>;
  }

  const { student, tasks, completed_tasks, remaining_tasks } = progressData;
  const filteredTasks =
    statusFilter === "All"
      ? tasks
      : tasks.filter((t) => t.status === statusFilter);

  return (
    <div>
      {toast && <div className="alert alert-success">{toast}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Student Progress Header Card */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header" style={{ marginBottom: "12px" }}>
          <div>
            <h3 className="card-title">
              {student.name} ({student.student_id}) — Task Progress
            </h3>
            <p className="card-subtitle">
              {student.department} • Started {student.start_date} • Target End{" "}
              {student.target_end_date}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "26px", fontWeight: 800, color: "#4f46e5" }}>
              {student.completion_percentage}%
            </div>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {completed_tasks.length} Completed • {remaining_tasks.length} Remaining
            </div>
          </div>
        </div>

        <div className="progress-track" style={{ height: "12px", marginBottom: "14px" }}>
          <div
            className={`progress-fill ${
              student.completion_percentage === 100 ? "success" : ""
            }`}
            style={{ width: `${student.completion_percentage}%` }}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <span className="badge badge-completed">
              <CheckCircle2 size={13} /> Completed: {student.completed_tasks}
            </span>
            <span className="badge badge-review">
              Review: {student.review_tasks}
            </span>
            <span className="badge badge-in-progress">
              In Progress: {student.in_progress_tasks}
            </span>
            <span className="badge badge-not-started">
              Not Started: {student.not_started_tasks}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Filter size={15} color="#64748b" />
            {["All", ...STATUS_OPTIONS].map((st) => (
              <button
                key={st}
                className={`btn btn-sm ${
                  statusFilter === st ? "btn-primary" : "btn-secondary"
                }`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Task List */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Internship Tasks ({filteredTasks.length})</h3>
            <p className="card-subtitle">
              Change task status, log hours spent, or add mentor notes
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredTasks.map((task) => {
            const draft = draftEdits[task.id] || {
              status: task.status,
              hours_spent: task.hours_spent,
              notes: task.notes || "",
            };
            const isSaving = savingTaskId === task.id;

            return (
              <div
                key={task.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "14px",
                  padding: "16px",
                  background: task.status === "Completed" ? "#f0fdf4" : "#ffffff",
                  transition: "border-color 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                    marginBottom: "10px",
                  }}
                >
                  <div style={{ flex: "1 1 320px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "15px" }}>
                        {task.task_number}. {task.task_name}
                      </strong>
                      <span className={getStatusBadgeClass(task.status)}>
                        {task.status}
                      </span>
                      <span style={{ fontSize: "11.5px", color: "#64748b" }}>
                        {task.category} • Est. {task.estimated_hours}h
                      </span>
                    </div>
                    <p style={{ fontSize: "12.5px", color: "#475569", marginTop: "4px" }}>
                      {task.description}
                    </p>
                  </div>

                  <div style={{ fontSize: "11.5px", color: "#64748b", display: "flex", alignItems: "center", gap: "5px" }}>
                    <Clock size={13} /> Updated: {task.updated_at}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "180px 120px 1fr auto",
                    gap: "10px",
                    alignItems: "center",
                  }}
                >
                  <select
                    className="select"
                    value={draft.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setDraftEdits((prev) => ({
                        ...prev,
                        [task.id]: { ...draft, status: nextStatus },
                      }));
                      handleTaskUpdate(task.id, nextStatus);
                    }}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={200}
                    step="0.5"
                    title="Hours spent"
                    value={draft.hours_spent}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({
                        ...prev,
                        [task.id]: { ...draft, hours_spent: e.target.value },
                      }))
                    }
                  />

                  <input
                    className="input"
                    placeholder="Progress notes..."
                    value={draft.notes}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({
                        ...prev,
                        [task.id]: { ...draft, notes: e.target.value },
                      }))
                    }
                  />

                  <button
                    className="btn btn-primary btn-sm"
                    disabled={isSaving}
                    onClick={() => handleTaskUpdate(task.id)}
                  >
                    <Save size={14} /> {isSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
