import React, { useEffect, useState } from "react";
import {
  BrainCircuit,
  ShieldAlert,
  Info,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { api } from "../api";
import { getLikelihoodBadgeClass, getRiskBadgeClass } from "../utils";

export default function PredictionRiskPage({
  studentId,
  onSelectStudent,
  onNavigate,
}) {
  const [prediction, setPrediction] = useState(null);
  const [riskDetail, setRiskDetail] = useState(null);
  const [allRisks, setAllRisks] = useState([]);
  const [allPredictions, setAllPredictions] = useState([]);
  const [riskFilter, setRiskFilter] = useState("All");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [predRes, riskRes, allRiskRes, allPredRes] = await Promise.all([
          api.getPrediction(studentId),
          api.getRisk(studentId),
          api.getAllRisks(),
          api.getAllPredictions(),
        ]);
        if (!active) return;
        setPrediction(predRes);
        setRiskDetail(riskRes);
        setAllRisks(allRiskRes.assessments || []);
        setAllPredictions(allPredRes.predictions || []);
        setError("");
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
  if (!prediction || !riskDetail) {
    return <div className="loading-state">Running AI completion &amp; risk analysis...</div>;
  }

  const predByStudent = {};
  allPredictions.forEach((p) => {
    predByStudent[p.student_id] = p;
  });

  const filteredRisks =
    riskFilter === "All"
      ? allRisks
      : allRisks.filter((r) => r.risk_level === riskFilter);

  return (
    <div>
      {/* Transparency Notice */}
      {prediction.transparency_note && (
        <div className="alert alert-info">
          <Info size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>AI Model Transparency:</strong> {prediction.transparency_note}
          </div>
        </div>
      )}

      {/* Selected Student Prediction & Risk Cards */}
      <div className="grid-2" style={{ marginBottom: "20px" }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                AI Completion Prediction — {prediction.student_name}
              </h3>
              <p className="card-subtitle">{prediction.model_type}</p>
            </div>
            <BrainCircuit size={22} color="#4f46e5" />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              borderRadius: "14px",
              background: "var(--brand-soft)",
              marginBottom: "16px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#475569", fontWeight: 600 }}>
                Predicted Completion Likelihood
              </div>
              <div style={{ fontSize: "34px", fontWeight: 800, color: "#0f172a" }}>
                {prediction.prediction_percentage}%
              </div>
            </div>
            <span
              className={getLikelihoodBadgeClass(prediction.likelihood)}
              style={{ fontSize: "14px", padding: "7px 14px" }}
            >
              {prediction.likelihood} Likelihood
            </span>
          </div>

          <div className="progress-track" style={{ height: "11px", marginBottom: "16px" }}>
            <div
              className={`progress-fill ${
                prediction.prediction_percentage >= 75
                  ? "success"
                  : prediction.prediction_percentage >= 52
                  ? ""
                  : "danger"
              }`}
              style={{ width: `${prediction.prediction_percentage}%` }}
            />
          </div>

          <h4 style={{ fontSize: "13px", fontWeight: 700, marginBottom: "10px" }}>
            Prediction Feature Breakdown
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {(prediction.factors || []).map((f) => (
              <div
                key={f.label}
                style={{
                  padding: "9px 12px",
                  borderRadius: "10px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontSize: "12.5px",
                }}
              >
                <div>
                  <strong>{f.label}</strong>
                  <div style={{ color: "#64748b", fontSize: "11.5px" }}>{f.value}</div>
                </div>
                <span style={{ fontWeight: 600, color: "#4f46e5", textAlign: "right" }}>
                  {f.impact}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                Risk Assessment — {riskDetail.student_name}
              </h3>
              <p className="card-subtitle">
                Rule-based internship completion risk evaluation
              </p>
            </div>
            <ShieldAlert size={22} color="#ef4444" />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              borderRadius: "14px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#475569", fontWeight: 600 }}>
                Risk Score (0 - 100)
              </div>
              <div style={{ fontSize: "34px", fontWeight: 800, color: "#0f172a" }}>
                {riskDetail.risk_score}
                <span style={{ fontSize: "15px", color: "#64748b", fontWeight: 600 }}>
                  {" "}
                  / 100
                </span>
              </div>
            </div>
            <span
              className={getRiskBadgeClass(riskDetail.risk_level)}
              style={{ fontSize: "14px", padding: "7px 14px" }}
            >
              {riskDetail.risk_level}
            </span>
          </div>

          <h4 style={{ fontSize: "13px", fontWeight: 700, marginBottom: "8px" }}>
            Identified Risk Reasons
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px", marginBottom: "14px" }}>
            {riskDetail.reasons.map((reason, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "flex-start",
                  fontSize: "12.5px",
                  color: "#334155",
                }}
              >
                <AlertTriangle
                  size={15}
                  color={riskDetail.risk_level === "Low Risk" ? "#10b981" : "#f59e0b"}
                  style={{ flexShrink: 0, marginTop: "2px" }}
                />
                <span>{reason}</span>
              </div>
            ))}
          </div>

          <h4 style={{ fontSize: "13px", fontWeight: 700, marginBottom: "8px" }}>
            Recommended Actions
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
            {riskDetail.recommended_actions.map((action, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "flex-start",
                  fontSize: "12.5px",
                  color: "#1e293b",
                }}
              >
                <CheckCircle2
                  size={15}
                  color="#4f46e5"
                  style={{ flexShrink: 0, marginTop: "2px" }}
                />
                <span>{action}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cohort Risk Identification Table */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <div>
            <h3 className="card-title">Cohort Risk Identification Matrix</h3>
            <p className="card-subtitle">
              All interns evaluated by completion gap, remaining tasks, and activity recency
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {["All", "High Risk", "Medium Risk", "Low Risk"].map((lvl) => (
              <button
                key={lvl}
                className={`btn btn-sm ${
                  riskFilter === lvl ? "btn-primary" : "btn-secondary"
                }`}
                onClick={() => setRiskFilter(lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Completion</th>
                <th>Remaining Tasks</th>
                <th>AI Prediction</th>
                <th>Risk Level</th>
                <th>Reason for Risk</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRisks.map((r) => {
                const pred = predByStudent[r.student_id];
                return (
                  <tr
                    key={r.student_id}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelectStudent(r.student_id)}
                  >
                    <td>
                      <strong>{r.student_id}</strong>
                    </td>
                    <td>
                      <strong>{r.student_name}</strong>
                      <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                        {r.department}
                      </div>
                    </td>
                    <td>
                      <strong>{r.completion_percentage}%</strong>
                    </td>
                    <td>
                      {r.remaining_tasks} task(s)
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        {r.days_remaining}d left
                      </div>
                    </td>
                    <td>
                      {pred && (
                        <span className={getLikelihoodBadgeClass(pred.likelihood)}>
                          {pred.likelihood} ({pred.prediction_percentage}%)
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={getRiskBadgeClass(r.risk_level)}>
                        {r.risk_level}
                      </span>
                    </td>
                    <td style={{ maxWidth: "280px", fontSize: "12.5px" }}>
                      {r.reason}
                    </td>
                    <td style={{ maxWidth: "240px", fontSize: "12.5px" }}>
                      <div>{r.recommended_actions[0]}</div>
                      <button
                        className="btn btn-sm btn-soft"
                        style={{ marginTop: "6px" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStudent(r.student_id);
                          onNavigate("timeline");
                        }}
                      >
                        Open Planner
                      </button>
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
