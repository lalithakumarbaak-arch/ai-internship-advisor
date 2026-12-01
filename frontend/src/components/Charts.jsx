import React from "react";

export function OverallProgressDonut({ breakdown = [], avgCompletion = 0 }) {
  const total = breakdown.reduce((acc, item) => acc + item.count, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
      <div style={{ position: "relative", width: "160px", height: "160px", flexShrink: 0 }}>
        <svg viewBox="0 0 160 160" width="160" height="160">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="18"
          />
          {breakdown.map((seg) => {
            const fraction = seg.count / total;
            const segLength = fraction * circumference;
            const offset = cumulativeOffset;
            cumulativeOffset += segLength;
            if (seg.count === 0) return null;
            return (
              <circle
                key={seg.name}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={`${segLength} ${circumference - segLength}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 80 80)"
                style={{ transition: "stroke-dasharray 0.5s ease" }}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>
            {avgCompletion}%
          </span>
          <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
            Avg Progress
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: "180px", display: "flex", flexDirection: "column", gap: "10px" }}>
        {breakdown.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div
              key={item.name}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "13px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: item.color,
                    display: "inline-block",
                  }}
                />
                <span style={{ color: "#334155", fontWeight: 500 }}>{item.name}</span>
              </div>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>
                {item.count}{" "}
                <span style={{ color: "#64748b", fontWeight: 500, fontSize: "11.5px" }}>
                  ({pct}%)
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TaskCompletionBarChart({ tasks = [] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "11px" }}>
      {tasks.map((task) => (
        <div key={task.task_number}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "12.5px",
              marginBottom: "4px",
            }}
          >
            <span style={{ fontWeight: 600, color: "#1e293b" }}>
              {task.task_number}. {task.task_name}
            </span>
            <span style={{ color: "#475569", fontWeight: 600 }}>
              {task.completed}/{task.total} ({task.completion_rate}%)
            </span>
          </div>
          <div className="progress-track" style={{ height: "8px" }}>
            <div
              className="progress-fill"
              style={{
                width: `${task.completion_rate}%`,
                background:
                  task.completion_rate >= 75
                    ? "linear-gradient(90deg, #10b981, #059669)"
                    : task.completion_rate >= 45
                    ? "linear-gradient(90deg, #3b82f6, #6366f1)"
                    : "linear-gradient(90deg, #8b5cf6, #ec4899)",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StudentPerformanceChart({ students = [], onSelectStudent }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "13px" }}>
      {students.map((s) => {
        const behind = s.completion_percentage + 12 < s.expected_completion_pct;
        return (
          <div
            key={s.student_id}
            onClick={() => onSelectStudent && onSelectStudent(s.student_id)}
            style={{
              cursor: onSelectStudent ? "pointer" : "default",
              padding: "6px 8px",
              borderRadius: "10px",
              transition: "background 0.15s ease",
            }}
            title="Click to inspect student"
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "12.5px",
                marginBottom: "5px",
              }}
            >
              <div>
                <strong style={{ color: "#0f172a" }}>{s.name}</strong>{" "}
                <span style={{ color: "#64748b", fontSize: "11.5px" }}>
                  ({s.student_id})
                </span>
              </div>
              <div style={{ fontSize: "12px", fontWeight: 700 }}>
                <span style={{ color: behind ? "#dc2626" : "#4f46e5" }}>
                  {s.completion_percentage}%
                </span>
                <span style={{ color: "#94a3b8", fontWeight: 500 }}>
                  {" "}
                  / exp {s.expected_completion_pct}%
                </span>
              </div>
            </div>
            <div
              style={{
                position: "relative",
                height: "10px",
                background: "#f1f5f9",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${s.completion_percentage}%`,
                  height: "100%",
                  borderRadius: "999px",
                  background:
                    s.completion_percentage === 100
                      ? "linear-gradient(90deg, #10b981, #059669)"
                      : behind
                      ? "linear-gradient(90deg, #f97316, #ef4444)"
                      : "linear-gradient(90deg, #2563eb, #7c3aed)",
                  transition: "width 0.4s ease",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: `${Math.min(s.expected_completion_pct, 99)}%`,
                  top: 0,
                  bottom: 0,
                  width: "2px",
                  background: "#0f172a",
                  opacity: 0.45,
                }}
                title={`Expected pace: ${s.expected_completion_pct}%`}
              />
            </div>
          </div>
        );
      })}
      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
        * Dark vertical marker indicates expected schedule pace based on start date.
      </div>
    </div>
  );
}
