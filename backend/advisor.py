"""
Core data management, progress calculations, timeline planning,
and dashboard aggregation for AI Internship Completion Advisor.
Uses JSON files and Python dictionaries (no database).
"""

import json
import os
import re
from datetime import date, datetime, timedelta
try:
    import pandas as pd
except ImportError:
    pd = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
STUDENTS_FILE = os.path.join(DATA_DIR, "students.json")
PROGRESS_FILE = os.path.join(DATA_DIR, "progress.json")

VALID_STATUSES = ["Not Started", "In Progress", "Review", "Completed"]
DEFAULT_DURATION_DAYS = 60


def _read_json(filepath, default):
    if not os.path.exists(filepath):
        return default
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)


def _write_json(filepath, payload):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)


def load_students():
    return _read_json(STUDENTS_FILE, [])


def save_students(students):
    _write_json(STUDENTS_FILE, students)


def load_progress():
    return _read_json(PROGRESS_FILE, {"tasks_catalog": [], "student_tasks": []})


def save_progress(progress_data):
    _write_json(PROGRESS_FILE, progress_data)


def parse_date(value):
    if isinstance(value, date):
        return value
    return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()


def get_tasks_catalog():
    return load_progress().get("tasks_catalog", [])


def get_student_tasks(student_id):
    progress = load_progress()
    catalog_map = {
        item["task_number"]: item for item in progress.get("tasks_catalog", [])
    }
    tasks = [
        t for t in progress.get("student_tasks", []) if t["student_id"] == student_id
    ]
    tasks.sort(key=lambda x: x["task_number"])

    enriched = []
    for task in tasks:
        meta = catalog_map.get(task["task_number"], {})
        enriched.append(
            {
                **task,
                "category": meta.get("category", "General"),
                "estimated_hours": meta.get("estimated_hours", 6),
                "description": meta.get("description", ""),
                "resources": meta.get("resources", []),
            }
        )
    return enriched


def enrich_student_record(student, tasks=None):
    if tasks is None:
        tasks = get_student_tasks(student["student_id"])

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t["status"] == "Completed")
    in_progress_tasks = sum(1 for t in tasks if t["status"] == "In Progress")
    review_tasks = sum(1 for t in tasks if t["status"] == "Review")
    not_started_tasks = sum(1 for t in tasks if t["status"] == "Not Started")
    pending_tasks = total_tasks - completed_tasks

    completion_percentage = (
        round((completed_tasks / total_tasks) * 100, 1) if total_tasks > 0 else 0.0
    )
    total_hours_spent = round(sum(float(t.get("hours_spent", 0)) for t in tasks), 1)

    today = date.today()
    start_dt = parse_date(student["start_date"])
    duration_days = int(student.get("duration_days", DEFAULT_DURATION_DAYS))
    target_end_dt = start_dt + timedelta(days=duration_days)

    days_elapsed = max((today - start_dt).days, 0)
    days_remaining = max((target_end_dt - today).days, 0)
    expected_completion_pct = round(
        min((days_elapsed / max(duration_days, 1)) * 100, 100.0), 1
    )

    active_dates = [
        t.get("updated_at")
        for t in tasks
        if t.get("status") != "Not Started" and t.get("updated_at")
    ]
    last_active = max(active_dates) if active_dates else student["start_date"]
    days_since_last_active = max((today - parse_date(last_active)).days, 0)

    return {
        **student,
        "duration_days": duration_days,
        "target_end_date": target_end_dt.isoformat(),
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "review_tasks": review_tasks,
        "not_started_tasks": not_started_tasks,
        "pending_tasks": pending_tasks,
        "completion_percentage": completion_percentage,
        "total_hours_spent": total_hours_spent,
        "days_elapsed": days_elapsed,
        "days_remaining": days_remaining,
        "expected_completion_pct": expected_completion_pct,
        "last_active": last_active,
        "days_since_last_active": days_since_last_active,
    }


def get_all_students_enriched():
    students = load_students()
    progress = load_progress()
    all_tasks = progress.get("student_tasks", [])
    tasks_by_student = {}
    for t in all_tasks:
        tasks_by_student.setdefault(t["student_id"], []).append(t)

    return [
        enrich_student_record(s, tasks_by_student.get(s["student_id"], []))
        for s in students
    ]


def get_student_enriched(student_id):
    students = load_students()
    for s in students:
        if s["student_id"] == student_id:
            return enrich_student_record(s)
    return None


def validate_student_payload(payload, is_update=False):
    errors = []
    if not is_update:
        for field in ["name", "email", "department", "start_date"]:
            if not str(payload.get(field, "")).strip():
                errors.append(f"Field '{field}' is required.")

    if "email" in payload and payload["email"]:
        email_pattern = r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"
        if not re.match(email_pattern, str(payload["email"]).strip()):
            errors.append("Invalid email format.")

    if "start_date" in payload and payload["start_date"]:
        try:
            parse_date(payload["start_date"])
        except ValueError:
            errors.append("start_date must be in YYYY-MM-DD format.")

    if "duration_days" in payload and payload["duration_days"] is not None:
        try:
            dur = int(payload["duration_days"])
            if dur < 7 or dur > 365:
                errors.append("duration_days must be between 7 and 365.")
        except (TypeError, ValueError):
            errors.append("duration_days must be a valid integer.")

    return errors


def _next_student_id(students):
    nums = []
    for s in students:
        match = re.search(r"(\d+)$", s["student_id"])
        if match:
            nums.append(int(match.group(1)))
    next_num = max(nums, default=0) + 1
    return f"STU{next_num:03d}"


def create_student(payload):
    errors = validate_student_payload(payload, is_update=False)
    if errors:
        return None, errors

    students = load_students()
    requested_id = str(payload.get("student_id", "")).strip().upper()
    student_id = requested_id if requested_id else _next_student_id(students)

    if any(s["student_id"].upper() == student_id for s in students):
        return None, [f"Student ID '{student_id}' already exists."]

    new_student = {
        "student_id": student_id,
        "name": str(payload["name"]).strip(),
        "email": str(payload["email"]).strip(),
        "department": str(payload["department"]).strip(),
        "start_date": str(payload["start_date"]).strip()[:10],
        "duration_days": int(payload.get("duration_days") or DEFAULT_DURATION_DAYS),
        "mentor": str(payload.get("mentor") or "Dr. Kavita Nair").strip(),
        "weekly_target_hours": int(payload.get("weekly_target_hours") or 15),
    }

    students.append(new_student)
    save_students(students)

    # Initialize all 10 standard internship tasks for the new student
    progress = load_progress()
    catalog = progress.get("tasks_catalog", [])
    student_tasks = progress.get("student_tasks", [])
    for item in catalog:
        student_tasks.append(
            {
                "id": f"{student_id}-{item['task_number']}",
                "student_id": student_id,
                "task_number": item["task_number"],
                "task_name": item["task_name"],
                "status": "Not Started",
                "hours_spent": 0.0,
                "updated_at": new_student["start_date"],
                "notes": "",
            }
        )
    progress["student_tasks"] = student_tasks
    save_progress(progress)

    return get_student_enriched(student_id), []


def update_student(student_id, payload):
    errors = validate_student_payload(payload, is_update=True)
    if errors:
        return None, errors

    students = load_students()
    updated = None
    for idx, s in enumerate(students):
        if s["student_id"] == student_id:
            for key in [
                "name",
                "email",
                "department",
                "start_date",
                "mentor",
            ]:
                if key in payload and str(payload[key]).strip():
                    s[key] = str(payload[key]).strip()
            if "duration_days" in payload and payload["duration_days"] is not None:
                s["duration_days"] = int(payload["duration_days"])
            if "weekly_target_hours" in payload and payload["weekly_target_hours"] is not None:
                s["weekly_target_hours"] = int(payload["weekly_target_hours"])
            students[idx] = s
            updated = s
            break

    if not updated:
        return None, [f"Student '{student_id}' not found."]

    save_students(students)
    return get_student_enriched(student_id), []


def update_task_status(task_identifier, payload):
    status = payload.get("status")
    if status and status not in VALID_STATUSES:
        return None, [f"Status must be one of: {', '.join(VALID_STATUSES)}."]

    progress = load_progress()
    tasks = progress.get("student_tasks", [])
    student_id_hint = payload.get("student_id")
    target_task = None

    for idx, task in enumerate(tasks):
        if task["id"] == task_identifier:
            target_task = (idx, task)
            break
        if (
            student_id_hint
            and task["student_id"] == student_id_hint
            and str(task["task_number"]) == str(task_identifier)
        ):
            target_task = (idx, task)
            break

    if not target_task:
        return None, [f"Task '{task_identifier}' not found."]

    idx, task = target_task
    if status:
        task["status"] = status
    if "hours_spent" in payload and payload["hours_spent"] is not None:
        try:
            hours = float(payload["hours_spent"])
            if hours < 0 or hours > 200:
                return None, ["hours_spent must be between 0 and 200."]
            task["hours_spent"] = round(hours, 1)
        except (TypeError, ValueError):
            return None, ["hours_spent must be a valid number."]
    if "notes" in payload and payload["notes"] is not None:
        task["notes"] = str(payload["notes"]).strip()

    task["updated_at"] = date.today().isoformat()
    tasks[idx] = task
    progress["student_tasks"] = tasks
    save_progress(progress)

    student = get_student_enriched(task["student_id"])
    return {"task": task, "student": student}, []


def generate_daily_timeline(student_id):
    student = get_student_enriched(student_id)
    if not student:
        return None

    tasks = get_student_tasks(student_id)
    priority_order = {"Review": 0, "In Progress": 1, "Not Started": 2}
    remaining = [t for t in tasks if t["status"] != "Completed"]
    remaining.sort(key=lambda t: (priority_order.get(t["status"], 3), t["task_number"]))

    today = date.today()
    available_days = max(student["days_remaining"], 1)
    remaining_count = len(remaining)

    if remaining_count == 0:
        return {
            "student_id": student_id,
            "student_name": student["name"],
            "remaining_tasks": 0,
            "available_days": available_days,
            "target_end_date": student["target_end_date"],
            "recommended_daily_tasks": 0.0,
            "recommended_daily_hours": 0.0,
            "upcoming_deadlines": [],
            "schedule": [],
            "summary_note": "All 10 internship tasks are completed. Ready for final report generation.",
        }

    total_remaining_hours = round(
        sum(
            max(float(t.get("estimated_hours", 6)) - float(t.get("hours_spent", 0)), 1.5)
            for t in remaining
        ),
        1,
    )
    recommended_daily_tasks = round(remaining_count / available_days, 2)
    recommended_daily_hours = round(total_remaining_hours / available_days, 1)

    # Build a practical calendar schedule over the next min(available_days, 14) days
    # or enough days to cover all remaining tasks
    plan_horizon = min(max(available_days, remaining_count), 14)
    days_per_task = max(plan_horizon // remaining_count, 1)

    schedule = []
    upcoming_deadlines = []

    for i, task in enumerate(remaining):
        offset_days = min(i * days_per_task + (days_per_task - 1), max(available_days - 1, 0))
        due_dt = today + timedelta(days=offset_days)
        est_rem_hrs = round(
            max(float(task.get("estimated_hours", 6)) - float(task.get("hours_spent", 0)), 1.5),
            1,
        )
        action = (
            "Finalize & submit mentor review"
            if task["status"] == "Review"
            else "Complete implementation & test"
            if task["status"] == "In Progress"
            else "Build & validate module"
        )
        upcoming_deadlines.append(
            {
                "task_number": task["task_number"],
                "task_name": task["task_name"],
                "current_status": task["status"],
                "target_date": due_dt.isoformat(),
                "weekday": due_dt.strftime("%a"),
                "estimated_remaining_hours": est_rem_hrs,
                "action": action,
            }
        )

    # Group into calendar day slots starting today
    calendar_days = min(max(available_days, 7), 14)
    for d in range(calendar_days):
        slot_dt = today + timedelta(days=d)
        slot_iso = slot_dt.isoformat()
        due_today = [u for u in upcoming_deadlines if u["target_date"] == slot_iso]

        if due_today:
            focus = ", ".join(u["task_name"] for u in due_today)
            hrs = round(sum(u["estimated_remaining_hours"] for u in due_today), 1)
        else:
            # Find the next upcoming task being worked on during this day
            upcoming_task = next(
                (u for u in upcoming_deadlines if u["target_date"] > slot_iso),
                upcoming_deadlines[-1],
            )
            focus = f"Work on {upcoming_task['task_name']}"
            hrs = min(max(recommended_daily_hours, 1.5), 4.0)

        schedule.append(
            {
                "day_index": d + 1,
                "date": slot_iso,
                "day_num": slot_dt.day,
                "month": slot_dt.strftime("%b"),
                "weekday": slot_dt.strftime("%a"),
                "is_today": d == 0,
                "is_milestone": len(due_today) > 0,
                "milestone_tasks": [u["task_name"] for u in due_today],
                "focus": focus,
                "recommended_hours": hrs,
            }
        )

    return {
        "student_id": student_id,
        "student_name": student["name"],
        "remaining_tasks": remaining_count,
        "available_days": available_days,
        "target_end_date": student["target_end_date"],
        "total_remaining_hours": total_remaining_hours,
        "recommended_daily_tasks": recommended_daily_tasks,
        "recommended_daily_hours": recommended_daily_hours,
        "upcoming_deadlines": upcoming_deadlines,
        "schedule": schedule,
        "summary_note": (
            f"Complete {remaining_count} remaining task(s) across {available_days} available day(s) "
            f"(~{max(recommended_daily_hours, 1.0)} hrs/day)."
        ),
    }


def get_recent_activities(limit=10):
    progress = load_progress()
    students = {s["student_id"]: s for s in load_students()}
    tasks = [
        t for t in progress.get("student_tasks", []) if t.get("status") != "Not Started"
    ]
    tasks.sort(key=lambda t: (t.get("updated_at", ""), t["task_number"]), reverse=True)

    activities = []
    for t in tasks[:limit]:
        student = students.get(t["student_id"], {})
        activities.append(
            {
                "id": t["id"],
                "student_id": t["student_id"],
                "student_name": student.get("name", t["student_id"]),
                "task_number": t["task_number"],
                "task_name": t["task_name"],
                "status": t["status"],
                "hours_spent": t.get("hours_spent", 0),
                "updated_at": t.get("updated_at"),
                "notes": t.get("notes", ""),
            }
        )
    return activities


def get_dashboard_summary(risk_assessments=None):
    students = get_all_students_enriched()
    progress = load_progress()
    all_tasks = progress.get("student_tasks", [])

    if not students:
        return {
            "total_students": 0,
            "total_tasks": 0,
            "completed_tasks": 0,
            "pending_tasks": 0,
            "students_at_risk": 0,
            "average_completion_percentage": 0.0,
            "status_breakdown": [],
            "task_completion_chart": [],
            "student_performance_chart": [],
            "recent_activities": [],
        }

    if pd is not None:
        df_students = pd.DataFrame(students)
        df_tasks = pd.DataFrame(all_tasks)

        total_students = int(len(df_students))
        total_tasks = int(len(df_tasks))
        completed_tasks = int((df_tasks["status"] == "Completed").sum())
        in_progress_tasks = int((df_tasks["status"] == "In Progress").sum())
        review_tasks = int((df_tasks["status"] == "Review").sum())
        not_started_tasks = int((df_tasks["status"] == "Not Started").sum())
        avg_completion = round(float(df_students["completion_percentage"].mean()), 1)
    else:
        total_students = len(students)
        total_tasks = len(all_tasks)
        completed_tasks = sum(1 for t in all_tasks if t["status"] == "Completed")
        in_progress_tasks = sum(1 for t in all_tasks if t["status"] == "In Progress")
        review_tasks = sum(1 for t in all_tasks if t["status"] == "Review")
        not_started_tasks = sum(1 for t in all_tasks if t["status"] == "Not Started")
        avg_completion = round(
            sum(float(s["completion_percentage"]) for s in students) / max(total_students, 1),
            1,
        )

    pending_tasks = total_tasks - completed_tasks

    students_at_risk = 0
    if risk_assessments:
        students_at_risk = sum(
            1 for r in risk_assessments if r["risk_level"] in ("High Risk", "Medium Risk")
        )

    status_breakdown = [
        {"name": "Completed", "count": completed_tasks, "color": "#10b981"},
        {"name": "Review", "count": review_tasks, "color": "#8b5cf6"},
        {"name": "In Progress", "count": in_progress_tasks, "color": "#3b82f6"},
        {"name": "Not Started", "count": not_started_tasks, "color": "#cbd5e1"},
    ]

    catalog = progress.get("tasks_catalog", [])
    task_completion_chart = []
    for item in catalog:
        t_num = item["task_number"]
        subset = [t for t in all_tasks if t["task_number"] == t_num]
        comp = sum(1 for t in subset if t["status"] == "Completed")
        rev = sum(1 for t in subset if t["status"] == "Review")
        prog = sum(1 for t in subset if t["status"] == "In Progress")
        tot = len(subset)
        rate = round((comp / tot) * 100, 1) if tot > 0 else 0.0
        task_completion_chart.append(
            {
                "task_number": t_num,
                "task_name": item["task_name"],
                "short_name": f"T{t_num}",
                "completed": comp,
                "review": rev,
                "in_progress": prog,
                "total": tot,
                "completion_rate": rate,
            }
        )

    student_performance_chart = [
        {
            "student_id": s["student_id"],
            "name": s["name"],
            "short_name": s["name"].split()[0],
            "completion_percentage": s["completion_percentage"],
            "expected_completion_pct": s["expected_completion_pct"],
            "completed_tasks": s["completed_tasks"],
            "pending_tasks": s["pending_tasks"],
            "total_hours_spent": s["total_hours_spent"],
        }
        for s in students
    ]

    return {
        "total_students": total_students,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "in_progress_tasks": in_progress_tasks,
        "review_tasks": review_tasks,
        "not_started_tasks": not_started_tasks,
        "students_at_risk": students_at_risk,
        "average_completion_percentage": avg_completion,
        "status_breakdown": status_breakdown,
        "task_completion_chart": task_completion_chart,
        "student_performance_chart": student_performance_chart,
        "recent_activities": get_recent_activities(8),
    }
