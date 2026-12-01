import React, { useState, useEffect } from "react";
import { X, AlertCircle } from "lucide-react";

const DEPARTMENTS = [
  "AI & Data Science",
  "Computer Science",
  "Machine Learning",
  "Data Engineering",
  "Software Engineering",
  "Information Technology",
];

export default function StudentModal({ isOpen, mode, student, onClose, onSave }) {
  const [form, setForm] = useState({
    student_id: "",
    name: "",
    email: "",
    department: "AI & Data Science",
    start_date: new Date().toISOString().slice(0, 10),
    duration_days: 60,
    mentor: "Dr. Kavita Nair",
    weekly_target_hours: 15,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode === "edit" && student) {
      setForm({
        student_id: student.student_id || "",
        name: student.name || "",
        email: student.email || "",
        department: student.department || "AI & Data Science",
        start_date: student.start_date || "",
        duration_days: student.duration_days || 60,
        mentor: student.mentor || "Dr. Kavita Nair",
        weekly_target_hours: student.weekly_target_hours || 15,
      });
    } else {
      setForm({
        student_id: "",
        name: "",
        email: "",
        department: "AI & Data Science",
        start_date: new Date().toISOString().slice(0, 10),
        duration_days: 60,
        mentor: "Dr. Kavita Nair",
        weekly_target_hours: 15,
      });
    }
    setError("");
  }, [mode, student, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Student Name is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!form.start_date) {
      setError("Internship Start Date is required.");
      return;
    }

    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save student.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header" style={{ marginBottom: "14px" }}>
          <div>
            <h3 className="card-title">
              {mode === "edit"
                ? `Update Student (${student?.student_id})`
                : "Add New Intern Student"}
            </h3>
            <p className="card-subtitle">
              {mode === "edit"
                ? "Modify student profile and internship timeline metadata."
                : "Automatically provisions all 10 AI internship tasks."}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {mode === "add" && (
              <div className="form-group">
                <label>Student ID (optional — auto-generated if blank)</label>
                <input
                  className="input"
                  placeholder="e.g., STU009"
                  value={form.student_id}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                />
              </div>
            )}

            <div className="form-group">
              <label>Student Full Name *</label>
              <input
                className="input"
                placeholder="e.g., Divya Menon"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input
                className="input"
                type="email"
                placeholder="divya.menon@alcottintern.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Department *</label>
              <select
                className="select"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Internship Start Date *</label>
              <input
                className="input"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Internship Duration (Days)</label>
              <input
                className="input"
                type="number"
                min={7}
                max={365}
                value={form.duration_days}
                onChange={(e) =>
                  setForm({ ...form, duration_days: Number(e.target.value) })
                }
              />
            </div>

            <div className="form-group">
              <label>Assigned Mentor</label>
              <input
                className="input"
                value={form.mentor}
                onChange={(e) => setForm({ ...form, mentor: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Weekly Target Hours</label>
              <input
                className="input"
                type="number"
                min={5}
                max={60}
                value={form.weekly_target_hours}
                onChange={(e) =>
                  setForm({ ...form, weekly_target_hours: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              marginTop: "20px",
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? "Saving..."
                : mode === "edit"
                ? "Update Student"
                : "Create Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
