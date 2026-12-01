import React, { useEffect, useState } from "react";
import { CalendarClock, Clock, CheckCircle2, Target } from "lucide-react";
import { api } from "../api";
import { getStatusBadgeClass } from "../utils";

export default function TimelinePage({ studentId }) {
  const [timeline, setTimeline] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.getTimeline(studentId);
        if (active) {
          setTimeline(res);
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
  if (!timeline) return <div className="loading-state">Building personalized timeline...</div>;

  return (
    <div>
      {/* Planner KPIs */}
      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Remaining Tasks</span>
            <Target size={18} color="#4f46e5" />
          </div>
          <div className="kpi-value">{timeline.remaining_tasks}</div>
          <div className="kpi-foot">Pending deliverables</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Available Days</span>
            <CalendarClock size={18} color="#2563eb" />
          </div>
          <div className="kpi-value">{timeline.available_days}</div>
          <div className="kpi-foot">Target end: {timeline.target_end_date}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Daily Task Target</span>
            <CheckCircle2 size={18} color="#10b981" />
          </div>
          <div className="kpi-value">{timeline.recommended_daily_tasks}</div>
          <div className="kpi-foot">Tasks per day pace</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Recommended Hours</span>
            <Clock size={18} color="#7c3aed" />
          </div>
          <div className="kpi-value">{timeline.recommended_daily_hours}h</div>
          <div className="kpi-foot">Study commitment / day</div>
        </div>
      </div>

      <div className="alert alert-info">
        <CalendarClock size={18} />
        <span>
          <strong>Daily Schedule Summary for {timeline.student_name}:</strong>{" "}
          {timeline.summary_note}
        </span>
      </div>

      {/* Calendar-Style 14-Day Timeline */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Calendar-Style Daily Completion Timeline</h3>
            <p className="card-subtitle">
              14-day rolling schedule highlighting today and target task completion dates
            </p>
          </div>
        </div>

        {timeline.schedule.length === 0 ? (
          <div className="alert alert-success" style={{ marginBottom: 0 }}>
            All tasks are completed! No pending schedule items remain.
          </div>
        ) : (
          <div className="calendar-grid">
            {timeline.schedule.map((slot) => (
              <div
                key={slot.date}
                className={`calendar-day ${slot.is_today ? "today" : ""} ${
                  slot.is_milestone ? "milestone" : ""
                }`}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>
                      {slot.weekday} • {slot.month} {slot.day_num}
                    </span>
                    {slot.is_today && (
                      <span className="badge badge-blue" style={{ padding: "2px 6px", fontSize: "10px" }}>
                        Today
                      </span>
                    )}
                    {slot.is_milestone && !slot.is_today && (
                      <span className="badge badge-purple" style={{ padding: "2px 6px", fontSize: "10px" }}>
                        Due
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a" }}>
                    {slot.focus}
                  </div>
                </div>
                <div style={{ fontSize: "11px", color: "#4f46e5", fontWeight: 700, marginTop: "8px" }}>
                  Target: {slot.recommended_hours} hrs
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Deadlines List */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Upcoming Task Deadlines</h3>
            <p className="card-subtitle">
              Prioritized sequence (Review &rarr; In Progress &rarr; Not Started)
            </p>
          </div>
        </div>

        {timeline.upcoming_deadlines.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#64748b" }}>
            No upcoming task deadlines — internship complete!
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Target Date</th>
                  <th>Task</th>
                  <th>Current Status</th>
                  <th>Recommended Action</th>
                  <th>Est. Remaining</th>
                </tr>
              </thead>
              <tbody>
                {timeline.upcoming_deadlines.map((u) => (
                  <tr key={u.task_number}>
                    <td>
                      <strong>{u.target_date}</strong> ({u.weekday})
                    </td>
                    <td>
                      <strong>
                        {u.task_number}. {u.task_name}
                      </strong>
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(u.current_status)}>
                        {u.current_status}
                      </span>
                    </td>
                    <td>{u.action}</td>
                    <td>{u.estimated_remaining_hours} hrs</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
