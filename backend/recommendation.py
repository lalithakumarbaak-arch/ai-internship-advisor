"""
Personalized Recommendation Engine for AI Internship Completion Advisor.
Generates progress-aware action plans, task prioritization, motivational
messages, daily reminders, and smart learning resources.
"""

from advisor import get_student_enriched, get_student_tasks


def generate_recommendations(student_id):
    student = get_student_enriched(student_id)
    if not student:
        return None

    tasks = get_student_tasks(student_id)
    comp_pct = float(student["completion_percentage"])

    review_tasks = [t for t in tasks if t["status"] == "Review"]
    in_progress_tasks = [t for t in tasks if t["status"] == "In Progress"]
    not_started_tasks = [t for t in tasks if t["status"] == "Not Started"]
    completed_tasks = [t for t in tasks if t["status"] == "Completed"]

    next_task = (
        review_tasks[0]
        if review_tasks
        else in_progress_tasks[0]
        if in_progress_tasks
        else not_started_tasks[0]
        if not_started_tasks
        else None
    )

    if comp_pct >= 100.0:
        tier = "Completed"
        headline = f"Congratulations, {student['name']}! Internship Completed"
        motivational_message = (
            "Outstanding dedication! You have successfully completed all 10 AI & Data Science "
            "internship modules and demonstrated strong consistency."
        )
        recommendations = [
            {
                "title": "Download Official Completion Report",
                "description": "Generate and export your comprehensive PDF progress report for Data Alcott Systems.",
                "priority": "High",
                "category": "Submission",
            },
            {
                "title": "Verify Certificate & Portfolio",
                "description": "Ensure your Certificate Verification module metadata and project repository links are up to date.",
                "priority": "Medium",
                "category": "Career",
            },
            {
                "title": "Prepare Capstone Showcase",
                "description": "Summarize key metrics from your Performance Analyzer and NLP Query Assistant for final evaluation.",
                "priority": "Low",
                "category": "Documentation",
            },
        ]
    elif comp_pct >= 70.0:
        tier = "High Progress"
        headline = "Final Stretch — Strong Completion Trajectory"
        motivational_message = (
            f"Great momentum, {student['name'].split()[0]}! You are at {comp_pct}% completion — "
            f"just {student['pending_tasks']} task(s) stand between you and full completion."
        )
        recommendations = [
            {
                "title": f"Complete Remaining {student['pending_tasks']} Task(s)",
                "description": (
                    f"Focus today on '{next_task['task_name']}' ({next_task['status']}) to cross the finish line."
                    if next_task
                    else "Complete remaining tasks."
                ),
                "priority": "High",
                "category": "Execution",
            },
            {
                "title": "Review Documentation & Code Quality",
                "description": "Verify README instructions, API responses, and validation edge cases across completed modules.",
                "priority": "Medium",
                "category": "Quality",
            },
            {
                "title": "Prepare Final Submission Package",
                "description": "Run end-to-end checks and preview your PDF Progress Report ahead of your target end date.",
                "priority": "Medium",
                "category": "Submission",
            },
        ]
    elif comp_pct >= 35.0:
        tier = "Medium Progress"
        headline = "Steady Progress — Keep Your Daily Rhythm"
        motivational_message = (
            f"You're halfway through the journey ({comp_pct}% done). Staying consistent for "
            "just 1.5 to 2 hours a day will bring every remaining task within reach."
        )
        recommendations = [
            {
                "title": "Complete Ongoing & Review Tasks First",
                "description": (
                    f"Finish '{in_progress_tasks[0]['task_name']}' before opening new modules."
                    if in_progress_tasks
                    else f"Follow up on '{review_tasks[0]['task_name']}' currently in Review."
                    if review_tasks
                    else f"Start '{next_task['task_name']}' today."
                ),
                "priority": "High",
                "category": "Focus",
            },
            {
                "title": "Review Completed Work",
                "description": f"Re-test your {len(completed_tasks)} completed module(s) to ensure clean integration with upcoming tasks.",
                "priority": "Medium",
                "category": "Quality",
            },
            {
                "title": "Follow a Consistent Daily Schedule",
                "description": f"Use the Timeline Planner to pace your {student['pending_tasks']} remaining tasks across {max(student['days_remaining'], 1)} available days.",
                "priority": "Medium",
                "category": "Planning",
            },
        ]
    else:
        tier = "Low Progress"
        headline = "Action Needed — Build Early Momentum"
        motivational_message = (
            f"Every expert started with task one, {student['name'].split()[0]}. Focusing on one "
            "small milestone today will immediately boost your completion confidence."
        )
        recommendations = [
            {
                "title": "Start Immediately with Priority Pending Tasks",
                "description": (
                    f"Begin with '{next_task['task_name']}' (~{next_task['estimated_hours']} hrs estimated) and log your progress today."
                    if next_task
                    else "Start with your first pending task."
                ),
                "priority": "High",
                "category": "Execution",
            },
            {
                "title": "Create a Daily Study Schedule",
                "description": "Block a fixed 2-hour daily slot on your calendar dedicated strictly to internship milestones.",
                "priority": "High",
                "category": "Planning",
            },
            {
                "title": "Spend Dedicated Focused Time on Internship Work",
                "description": f"Aim for at least {student.get('weekly_target_hours', 15)} hours/week and check in with your mentor ({student.get('mentor', 'Advisor')}).",
                "priority": "Medium",
                "category": "Consistency",
            },
        ]

    # Build smart learning resources from up to 3 active/upcoming pending tasks
    focus_tasks = (review_tasks + in_progress_tasks + not_started_tasks)[:3]
    if not focus_tasks:
        focus_tasks = completed_tasks[-2:]

    learning_resources = []
    seen_titles = set()
    for t in focus_tasks:
        for res in t.get("resources", []):
            if res["title"] not in seen_titles:
                seen_titles.add(res["title"])
                learning_resources.append(
                    {
                        "title": res["title"],
                        "type": res["type"],
                        "duration": res["duration"],
                        "for_task": t["task_name"],
                        "task_status": t["status"],
                    }
                )

    reminders = []
    if review_tasks:
        reminders.append(
            f"{len(review_tasks)} task(s) awaiting mentor review confirmation: "
            + ", ".join(t["task_name"] for t in review_tasks)
        )
    if in_progress_tasks:
        reminders.append(
            f"Resume In Progress task: {in_progress_tasks[0]['task_name']}."
        )
    if student["days_since_last_active"] >= 5 and comp_pct < 100:
        reminders.append(
            f"Reminder: It has been {student['days_since_last_active']} days since your last logged update."
        )
    if not reminders:
        reminders.append("All milestones are up to date for today!")

    return {
        "student_id": student_id,
        "student_name": student["name"],
        "completion_percentage": comp_pct,
        "progress_tier": tier,
        "headline": headline,
        "motivational_message": motivational_message,
        "next_recommended_task": (
            {
                "task_number": next_task["task_number"],
                "task_name": next_task["task_name"],
                "status": next_task["status"],
                "estimated_hours": next_task["estimated_hours"],
            }
            if next_task
            else None
        ),
        "recommendations": recommendations,
        "learning_resources": learning_resources,
        "daily_reminders": reminders,
    }
