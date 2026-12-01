"""
AI Completion Prediction and Risk Assessment module.
Uses Pandas, NumPy, and Scikit-learn (RandomForestClassifier when sufficient
labeled historical training data is available; otherwise uses a transparent,
interpretable rule-based prediction engine without fabricated ML accuracy).
"""

import json
import os
import numpy as np
try:
    import pandas as pd
except ImportError:
    pd = None
try:
    from sklearn.ensemble import RandomForestClassifier
except ImportError:
    RandomForestClassifier = None

from advisor import DATA_DIR, get_all_students_enriched, get_student_enriched

HISTORICAL_OUTCOMES_FILE = os.path.join(DATA_DIR, "historical_outcomes.json")
MIN_RF_TRAINING_SAMPLES = 30

FEATURE_COLUMNS = [
    "completion_percentage",
    "expected_completion_pct",
    "in_progress_tasks",
    "review_tasks",
    "total_hours_spent",
    "days_remaining",
    "days_since_last_active",
]


def _load_historical_outcomes():
    if not os.path.exists(HISTORICAL_OUTCOMES_FILE):
        return []
    with open(HISTORICAL_OUTCOMES_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data if isinstance(data, list) else []


def _build_feature_vector(student):
    return {
        "completion_percentage": float(student["completion_percentage"]),
        "expected_completion_pct": float(student["expected_completion_pct"]),
        "in_progress_tasks": float(student["in_progress_tasks"]),
        "review_tasks": float(student["review_tasks"]),
        "total_hours_spent": float(student["total_hours_spent"]),
        "days_remaining": float(student["days_remaining"]),
        "days_since_last_active": float(student["days_since_last_active"]),
    }


def _classify_likelihood(score):
    if score >= 75:
        return "High"
    if score >= 52:
        return "Medium"
    if score >= 30:
        return "Low"
    return "Very Low"


def _predict_with_random_forest(student, historical_records):
    X = np.array(
        [[float(rec[col]) for col in FEATURE_COLUMNS] for rec in historical_records],
        dtype=float,
    )
    y = np.array([int(rec["completed_on_time"]) for rec in historical_records], dtype=int)

    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X, y)

    vec = _build_feature_vector(student)
    X_pred = np.array([[float(vec[col]) for col in FEATURE_COLUMNS]], dtype=float)
    prob = float(clf.predict_proba(X_pred)[0][1]) * 100.0
    score = round(prob, 1)

    return {
        "student_id": student["student_id"],
        "student_name": student["name"],
        "prediction_percentage": score,
        "likelihood": _classify_likelihood(score),
        "model_type": "Random Forest Classifier (Scikit-learn)",
        "ml_active": True,
        "training_samples": len(historical_records),
        "minimum_required_samples": MIN_RF_TRAINING_SAMPLES,
        "factors": [
            {
                "label": col.replace("_", " ").title(),
                "value": round(float(vec[col]), 1),
                "impact": f"RF importance: {round(float(imp) * 100, 1)}%",
            }
            for col, imp in zip(FEATURE_COLUMNS, clf.feature_importances_)
        ],
    }


def _predict_rule_based(student, historical_count):
    comp_pct = float(student["completion_percentage"])
    expected_pct = float(student["expected_completion_pct"])
    pending = int(student["pending_tasks"])
    in_prog = int(student["in_progress_tasks"])
    review = int(student["review_tasks"])
    hours = float(student["total_hours_spent"])
    days_rem = int(student["days_remaining"])
    days_elapsed = int(student["days_elapsed"])
    inactive_days = int(student["days_since_last_active"])

    # If already 100% complete
    if comp_pct >= 100.0:
        return {
            "student_id": student["student_id"],
            "student_name": student["name"],
            "prediction_percentage": 99.0,
            "likelihood": "High",
            "model_type": "Transparent Rule-Based Prediction Engine",
            "ml_active": False,
            "training_samples": historical_count,
            "minimum_required_samples": MIN_RF_TRAINING_SAMPLES,
            "transparency_note": (
                f"Using transparent rule-based scoring because {historical_count} of "
                f"{MIN_RF_TRAINING_SAMPLES} real labeled historical records are available "
                "for Random Forest training (no synthetic accuracy metrics)."
            ),
            "metrics": {
                "pace_gap_pct": round(comp_pct - expected_pct, 1),
                "required_tasks_per_week": 0.0,
                "pipeline_bonus_pct": 0.0,
                "recency_penalty_pct": 0.0,
            },
            "factors": [
                {
                    "label": "Task Completion",
                    "value": "100% (10/10 tasks)",
                    "impact": "Positive — All internship tasks completed",
                },
                {
                    "label": "Total Time Invested",
                    "value": f"{hours} hrs",
                    "impact": "Positive — Full engagement achieved",
                },
            ],
        }

    # Weighted transparent components using NumPy clipping
    # 1. Effective progress (completed + partial credit for Review & In Progress)
    effective_tasks = student["completed_tasks"] + (0.65 * review) + (0.35 * in_prog)
    total_tasks = max(int(student["total_tasks"]), 1)
    effective_pct = (effective_tasks / total_tasks) * 100.0

    # 2. Schedule pace vs expected progress
    pace_gap = effective_pct - expected_pct
    pace_score = float(np.clip(50.0 + pace_gap * 0.85, 5.0, 95.0))

    # 3. Feasibility given remaining days & tasks
    weeks_left = max(days_rem / 7.0, 0.25)
    required_tasks_per_week = round(pending / weeks_left, 2)
    if required_tasks_per_week <= 1.2:
        feasibility_score = 92.0
    elif required_tasks_per_week <= 2.0:
        feasibility_score = 74.0
    elif required_tasks_per_week <= 3.5:
        feasibility_score = 48.0
    else:
        feasibility_score = 22.0

    # 4. Activity & time investment score
    expected_hours = max(days_elapsed * 1.1, 8.0)
    effort_ratio = min(hours / expected_hours, 1.3)
    activity_score = float(np.clip(effort_ratio * 78.0, 10.0, 95.0))

    # 5. Inactivity penalty
    if inactive_days <= 3:
        recency_penalty = 0.0
    elif inactive_days <= 7:
        recency_penalty = 6.0
    elif inactive_days <= 14:
        recency_penalty = 15.0
    else:
        recency_penalty = 25.0

    raw_score = (
        0.38 * effective_pct
        + 0.24 * pace_score
        + 0.22 * feasibility_score
        + 0.16 * activity_score
        - recency_penalty
    )
    final_score = round(float(np.clip(raw_score, 5.0, 98.0)), 1)
    likelihood = _classify_likelihood(final_score)

    factors = [
        {
            "label": "Completed & Active Pipeline",
            "value": f"{comp_pct}% done ({review} review, {in_prog} in progress)",
            "impact": "Positive" if effective_pct >= 50 else "Needs acceleration",
        },
        {
            "label": "Schedule Pace vs Expected",
            "value": f"{round(pace_gap, 1):+}% vs {expected_pct}% expected",
            "impact": "On/ahead of schedule" if pace_gap >= -5 else "Behind schedule",
        },
        {
            "label": "Remaining Workload Pace",
            "value": f"{required_tasks_per_week} tasks/week ({days_rem} days left)",
            "impact": "Manageable" if required_tasks_per_week <= 2.0 else "Heavy workload",
        },
        {
            "label": "Activity Recency",
            "value": f"{inactive_days} day(s) since last update ({hours} hrs logged)",
            "impact": (
                "Active"
                if inactive_days <= 3
                else f"Penalty (-{int(recency_penalty)} pts) for inactivity"
            ),
        },
    ]

    return {
        "student_id": student["student_id"],
        "student_name": student["name"],
        "prediction_percentage": final_score,
        "likelihood": likelihood,
        "model_type": "Transparent Rule-Based Prediction Engine",
        "ml_active": False,
        "training_samples": historical_count,
        "minimum_required_samples": MIN_RF_TRAINING_SAMPLES,
        "transparency_note": (
            f"Using transparent rule-based scoring because {historical_count} of "
            f"{MIN_RF_TRAINING_SAMPLES} real labeled historical records are available "
            "for Random Forest training (no synthetic accuracy metrics)."
        ),
        "metrics": {
            "pace_gap_pct": round(pace_gap, 1),
            "required_tasks_per_week": required_tasks_per_week,
            "effective_progress_pct": round(effective_pct, 1),
            "recency_penalty_pct": recency_penalty,
        },
        "factors": factors,
    }


def predict_student_completion(student_or_id):
    student = (
        get_student_enriched(student_or_id)
        if isinstance(student_or_id, str)
        else student_or_id
    )
    if not student:
        return None

    historical_records = _load_historical_outcomes()
    if RandomForestClassifier is not None and len(historical_records) >= MIN_RF_TRAINING_SAMPLES:
        return _predict_with_random_forest(student, historical_records)
    return _predict_rule_based(student, len(historical_records))


def assess_student_risk(student_or_id):
    student = (
        get_student_enriched(student_or_id)
        if isinstance(student_or_id, str)
        else student_or_id
    )
    if not student:
        return None

    comp_pct = float(student["completion_percentage"])
    expected_pct = float(student["expected_completion_pct"])
    pending = int(student["pending_tasks"])
    days_rem = int(student["days_remaining"])
    inactive_days = int(student["days_since_last_active"])
    hours = float(student["total_hours_spent"])

    if comp_pct >= 100.0:
        return {
            "student_id": student["student_id"],
            "student_name": student["name"],
            "department": student["department"],
            "completion_percentage": comp_pct,
            "remaining_tasks": pending,
            "days_remaining": days_rem,
            "days_since_last_active": inactive_days,
            "risk_level": "Low Risk",
            "risk_score": 0,
            "reason": "All internship tasks have been completed on schedule.",
            "reasons": ["100% task completion achieved."],
            "recommended_actions": [
                "Generate and download the official PDF completion report.",
                "Submit final documentation for certificate verification.",
            ],
        }

    risk_points = 0
    reasons = []
    actions = []

    pace_deficit = expected_pct - comp_pct
    if pace_deficit >= 30:
        risk_points += 40
        reasons.append(
            f"Completion ({comp_pct}%) is {round(pace_deficit, 1)}% behind schedule ({expected_pct}% expected)."
        )
        actions.append("Commit at least 2-3 hours daily to close the schedule gap.")
    elif pace_deficit >= 15:
        risk_points += 20
        reasons.append(
            f"Slightly behind schedule ({comp_pct}% completed vs {expected_pct}% expected)."
        )
        actions.append("Follow the daily timeline planner to finish 2 tasks this week.")

    if inactive_days >= 10:
        risk_points += 30
        reasons.append(f"No task progress logged in the last {inactive_days} days.")
        actions.append("Resume work today on the highest-priority pending task and update status.")
    elif inactive_days >= 5:
        risk_points += 15
        reasons.append(f"Low recent activity ({inactive_days} days since last update).")
        actions.append("Schedule a 15-minute mentor check-in to remove blockers.")

    if days_rem <= 14 and pending >= 4:
        risk_points += 30
        reasons.append(
            f"{pending} tasks remain with only {days_rem} day(s) left before target end date."
        )
        actions.append("Prioritize tasks already In Progress or Review before starting new modules.")
    elif days_rem <= 21 and pending >= 6:
        risk_points += 20
        reasons.append(f"High pending workload ({pending} tasks) relative to {days_rem} remaining days.")
        actions.append("Break remaining tasks into daily milestones using the Timeline Planner.")

    if hours < max(student["completed_tasks"] * 4.0, 10.0) and student["days_elapsed"] > 14:
        risk_points += 10
        reasons.append(f"Low logged effort ({hours} total hours over {student['days_elapsed']} days).")
        actions.append("Track daily study hours consistently alongside each task update.")

    risk_score = min(risk_points, 100)
    if risk_score >= 55:
        risk_level = "High Risk"
    elif risk_score >= 25:
        risk_level = "Medium Risk"
    else:
        risk_level = "Low Risk"

    if not reasons:
        reasons.append("Progress pace and activity levels align well with internship deadlines.")
    if not actions:
        actions.append("Maintain current momentum and submit tasks for mentor review promptly.")

    return {
        "student_id": student["student_id"],
        "student_name": student["name"],
        "department": student["department"],
        "completion_percentage": comp_pct,
        "remaining_tasks": pending,
        "days_remaining": days_rem,
        "days_since_last_active": inactive_days,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "reason": " ".join(reasons),
        "reasons": reasons,
        "recommended_actions": actions,
    }


def assess_all_risks():
    students = get_all_students_enriched()
    assessments = [assess_student_risk(s) for s in students]
    order = {"High Risk": 0, "Medium Risk": 1, "Low Risk": 2}
    assessments.sort(key=lambda r: (order.get(r["risk_level"], 3), -r["risk_score"]))
    return assessments
