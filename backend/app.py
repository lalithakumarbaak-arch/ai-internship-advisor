"""
Flask REST API server for AI Internship Completion Advisor.
Data Alcott Systems AI & Data Science Internship (Task ID: AI-SS-011).
"""

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS

from advisor import (
    create_student,
    generate_daily_timeline,
    get_all_students_enriched,
    get_dashboard_summary,
    get_student_enriched,
    get_student_tasks,
    get_tasks_catalog,
    update_student,
    update_task_status,
)
from chatbot import generate_chat_response
from prediction import (
    assess_all_risks,
    assess_student_risk,
    predict_student_completion,
)
from recommendation import generate_recommendations
from report import build_report_data, generate_pdf_report

app = Flask(__name__)
CORS(app)


@app.errorhandler(400)
def bad_request(err):
    return jsonify({"error": str(err)}), 400


@app.errorhandler(404)
def not_found(err):
    return jsonify({"error": "Resource not found."}), 404


@app.errorhandler(500)
def server_error(err):
    return jsonify({"error": "Internal server error.", "details": str(err)}), 500


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "AI Internship Completion Advisor"})


@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    risks = assess_all_risks()
    summary = get_dashboard_summary(risk_assessments=risks)
    students = get_all_students_enriched()
    predictions = [predict_student_completion(s) for s in students]
    return jsonify(
        {
            **summary,
            "risk_assessments": risks,
            "predictions": predictions,
        }
    )


@app.route("/api/notifications", methods=["GET"])
def notifications():
    risks = assess_all_risks()
    students = get_all_students_enriched()
    notes = []

    for r in risks:
        if r["risk_level"] == "High Risk":
            notes.append(
                {
                    "id": f"risk-{r['student_id']}",
                    "type": "risk",
                    "severity": "high",
                    "title": f"{r['student_name']} ({r['student_id']}) is High Risk",
                    "message": r["reasons"][0] if r["reasons"] else r["reason"],
                    "student_id": r["student_id"],
                }
            )

    for s in students:
        if s["review_tasks"] > 0:
            notes.append(
                {
                    "id": f"review-{s['student_id']}",
                    "type": "review",
                    "severity": "info",
                    "title": f"{s['review_tasks']} task(s) awaiting mentor review",
                    "message": f"{s['name']} has task(s) marked Review.",
                    "student_id": s["student_id"],
                }
            )
        if s["completion_percentage"] == 100.0:
            notes.append(
                {
                    "id": f"done-{s['student_id']}",
                    "type": "success",
                    "severity": "success",
                    "title": f"{s['name']} reached 100% completion",
                    "message": "Ready for completion certificate verification & PDF export.",
                    "student_id": s["student_id"],
                }
            )

    return jsonify({"notifications": notes, "unread_count": len(notes)})


@app.route("/api/tasks/catalog", methods=["GET"])
def tasks_catalog():
    return jsonify({"tasks": get_tasks_catalog()})


@app.route("/api/students", methods=["GET"])
def list_students():
    search = request.args.get("search", "").strip().lower()
    department = request.args.get("department", "").strip().lower()
    students = get_all_students_enriched()

    if search:
        students = [
            s
            for s in students
            if search in s["name"].lower() or search in s["student_id"].lower()
        ]
    if department and department != "all":
        students = [s for s in students if s["department"].lower() == department]

    # Attach prediction & risk summary for seamless frontend tables/cards
    enriched = []
    for s in students:
        pred = predict_student_completion(s)
        risk = assess_student_risk(s)
        enriched.append(
            {
                **s,
                "prediction_likelihood": pred["likelihood"],
                "prediction_percentage": pred["prediction_percentage"],
                "risk_level": risk["risk_level"],
                "risk_score": risk["risk_score"],
            }
        )
    return jsonify({"students": enriched, "count": len(enriched)})


@app.route("/api/students", methods=["POST"])
def add_student():
    payload = request.get_json(silent=True) or {}
    student, errors = create_student(payload)
    if errors:
        return jsonify({"error": errors[0], "errors": errors}), 400
    return jsonify({"student": student, "message": "Student created successfully."}), 201


@app.route("/api/students/<student_id>", methods=["GET"])
def get_student(student_id):
    student = get_student_enriched(student_id)
    if not student:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(
        {
            "student": student,
            "tasks": get_student_tasks(student_id),
            "prediction": predict_student_completion(student),
            "risk": assess_student_risk(student),
            "recommendations": generate_recommendations(student_id),
            "timeline": generate_daily_timeline(student_id),
        }
    )


@app.route("/api/students/<student_id>", methods=["PUT"])
def edit_student(student_id):
    payload = request.get_json(silent=True) or {}
    student, errors = update_student(student_id, payload)
    if errors:
        status_code = 404 if "not found" in errors[0].lower() else 400
        return jsonify({"error": errors[0], "errors": errors}), status_code
    return jsonify({"student": student, "message": "Student updated successfully."})


@app.route("/api/progress/<student_id>", methods=["GET"])
def get_progress(student_id):
    student = get_student_enriched(student_id)
    if not student:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    tasks = get_student_tasks(student_id)
    completed = [t for t in tasks if t["status"] == "Completed"]
    remaining = [t for t in tasks if t["status"] != "Completed"]
    return jsonify(
        {
            "student": student,
            "tasks": tasks,
            "completed_tasks": completed,
            "remaining_tasks": remaining,
        }
    )


@app.route("/api/tasks/<task_id>", methods=["PUT"])
def update_task(task_id):
    payload = request.get_json(silent=True) or {}
    result, errors = update_task_status(task_id, payload)
    if errors:
        status_code = 404 if "not found" in errors[0].lower() else 400
        return jsonify({"error": errors[0], "errors": errors}), status_code
    return jsonify(
        {
            **result,
            "message": "Task updated successfully.",
        }
    )


@app.route("/api/prediction/<student_id>", methods=["GET"])
def get_prediction(student_id):
    pred = predict_student_completion(student_id)
    if not pred:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(pred)


@app.route("/api/predictions", methods=["GET"])
def get_all_predictions():
    students = get_all_students_enriched()
    return jsonify(
        {"predictions": [predict_student_completion(s) for s in students]}
    )


@app.route("/api/risk/<student_id>", methods=["GET"])
def get_risk(student_id):
    risk = assess_student_risk(student_id)
    if not risk:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(risk)


@app.route("/api/risk", methods=["GET"])
def get_all_risks():
    return jsonify({"assessments": assess_all_risks()})


@app.route("/api/recommendations/<student_id>", methods=["GET"])
def get_recommendations(student_id):
    recs = generate_recommendations(student_id)
    if not recs:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(recs)


@app.route("/api/timeline/<student_id>", methods=["GET"])
def get_timeline(student_id):
    timeline = generate_daily_timeline(student_id)
    if not timeline:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(timeline)


@app.route("/api/chat", methods=["POST"])
def chat():
    payload = request.get_json(silent=True) or {}
    student_id = str(payload.get("student_id", "")).strip()
    message = str(payload.get("message", "")).strip()

    if not student_id:
        return jsonify({"error": "student_id is required."}), 400
    if not message:
        return jsonify({"error": "message cannot be empty."}), 400

    reply = generate_chat_response(student_id, message)
    if not reply:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(reply)


@app.route("/api/report/<student_id>", methods=["GET"])
def get_report(student_id):
    fmt = request.args.get("format", "json").lower()
    if fmt == "pdf":
        buffer, filename = generate_pdf_report(student_id)
        if not buffer:
            return jsonify({"error": f"Student '{student_id}' not found."}), 404
        return send_file(
            buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name=filename,
        )

    data = build_report_data(student_id)
    if not data:
        return jsonify({"error": f"Student '{student_id}' not found."}), 404
    return jsonify(data)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True, use_reloader=False)
