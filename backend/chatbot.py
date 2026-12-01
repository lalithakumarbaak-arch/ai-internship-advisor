"""
NLP Chat Assistant powered by NLTK and Scikit-learn.
Performs text preprocessing, tokenization, stopword removal, lemmatization,
intent identification, and live data-grounded response generation.
"""

import math
import os
import re
from collections import Counter
from datetime import datetime
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except ImportError:
    TfidfVectorizer = None
    cosine_similarity = None

from advisor import (
    generate_daily_timeline,
    get_student_enriched,
    get_student_tasks,
)
from prediction import assess_student_risk, predict_student_completion
from recommendation import generate_recommendations

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCAL_NLTK_DATA = os.path.join(BASE_DIR, "nltk_data")
if os.path.exists(LOCAL_NLTK_DATA) and LOCAL_NLTK_DATA not in nltk.data.path:
    nltk.data.path.insert(0, LOCAL_NLTK_DATA)

_LEMMATIZER = WordNetLemmatizer()

INTENT_EXAMPLES = {
    "completion_status": [
        "how much of my internship is completed",
        "what is my completion percentage",
        "show my current progress",
        "how far have I progressed",
        "percentage completed so far",
    ],
    "remaining_tasks": [
        "how many tasks are remaining",
        "which tasks are pending or left",
        "what tasks do I still need to finish",
        "list my incomplete tasks",
        "remaining pending modules",
    ],
    "today_focus": [
        "what should I complete today",
        "what task should I work on next",
        "what is my priority for today",
        "which module to start today",
        "today target task",
    ],
    "prediction": [
        "what is my completion prediction",
        "will I complete my internship on time",
        "predict my completion likelihood",
        "what are my chances of finishing",
        "ai prediction percentage",
    ],
    "risk_check": [
        "am I at risk",
        "what is my risk level",
        "check my internship risk assessment",
        "am I falling behind schedule",
        "why am I at risk",
    ],
    "daily_schedule": [
        "give me a daily schedule",
        "create my daily study plan",
        "show my timeline and upcoming deadlines",
        "how many hours per day should I study",
        "daily target schedule",
    ],
    "completion_guidance": [
        "how can I complete my internship",
        "give me personalized recommendations",
        "how can I improve my progress",
        "advice and tips to finish internship",
        "what actions should I take",
    ],
    "progress_report": [
        "generate my progress report",
        "create pdf completion report",
        "download my internship report",
        "export summary report",
    ],
    "resources": [
        "suggest learning resources",
        "study materials and tutorials for my tasks",
        "where can I learn for my current module",
    ],
    "greeting": [
        "hello",
        "hi there",
        "hey advisor",
        "good morning",
        "help me",
    ],
}

INTENT_KEYWORDS = {
    "completion_status": {"complete", "completed", "percentage", "progress", "much"},
    "remaining_tasks": {"remaining", "left", "pending", "incomplete", "many"},
    "today_focus": {"today", "next", "priority", "start"},
    "prediction": {"prediction", "predict", "likelihood", "chance", "chances"},
    "risk_check": {"risk", "behind", "danger", "delay"},
    "daily_schedule": {"schedule", "timeline", "daily", "deadline", "plan", "hour"},
    "completion_guidance": {"improve", "recommendation", "advice", "tip", "guide", "finish"},
    "progress_report": {"report", "pdf", "download", "export"},
    "resources": {"resource", "tutorial", "material", "learn", "study"},
    "greeting": {"hello", "hi", "hey", "morning", "afternoon", "help"},
}


def _safe_stopwords():
    try:
        return set(stopwords.words("english"))
    except LookupError:
        return {
            "i", "me", "my", "am", "is", "are", "was", "the", "a", "an",
            "of", "to", "in", "for", "on", "with", "and", "or", "do",
        }


def _safe_tokenize(text):
    try:
        return nltk.word_tokenize(text)
    except LookupError:
        return re.findall(r"[a-z0-9]+", text.lower())


def _safe_lemmatize(token):
    try:
        return _LEMMATIZER.lemmatize(token)
    except LookupError:
        return token


def preprocess_text(text):
    """Run NLTK preprocessing: clean, tokenize, remove stopwords, lemmatize."""
    cleaned = re.sub(r"[^a-zA-Z0-9\s]", " ", text.lower()).strip()
    tokens = [t for t in _safe_tokenize(cleaned) if t.isalnum()]
    stop_words = _safe_stopwords()
    filtered_tokens = [t for t in tokens if t not in stop_words]
    lemmatized_tokens = [_safe_lemmatize(t) for t in filtered_tokens]
    # Keep lemmatized full tokens too for TF-IDF phrases
    all_lemmas = [_safe_lemmatize(t) for t in tokens]
    return {
        "cleaned_text": cleaned,
        "tokens": tokens,
        "filtered_tokens": filtered_tokens,
        "lemmatized_tokens": lemmatized_tokens,
        "all_lemmas": all_lemmas,
    }


def _build_vectorizer():
    corpus = []
    labels = []
    for intent, phrases in INTENT_EXAMPLES.items():
        for phrase in phrases:
            prep = preprocess_text(phrase)
            doc = " ".join(prep["all_lemmas"]) or prep["cleaned_text"]
            corpus.append(doc)
            labels.append(intent)
    vectorizer = TfidfVectorizer(ngram_range=(1, 2))
    matrix = vectorizer.fit_transform(corpus)
    return vectorizer, matrix, labels


_VECTORIZER, _CORPUS_MATRIX, _CORPUS_LABELS = _build_vectorizer()


def identify_intent(user_message):
    prep = preprocess_text(user_message)
    query_doc = " ".join(prep["all_lemmas"]) or prep["cleaned_text"]
    if not query_doc:
        return "greeting", 0.5, prep

    query_vec = _VECTORIZER.transform([query_doc])
    sims = cosine_similarity(query_vec, _CORPUS_MATRIX)[0]

    intent_scores = {intent: 0.0 for intent in INTENT_EXAMPLES}
    for score, label in zip(sims, _CORPUS_LABELS):
        if score > intent_scores[label]:
            intent_scores[label] = float(score)

    lemma_set = set(prep["all_lemmas"])
    for intent, kw_set in INTENT_KEYWORDS.items():
        overlap = len(lemma_set & kw_set)
        if overlap > 0:
            intent_scores[intent] += 0.18 * overlap

    best_intent = max(intent_scores, key=intent_scores.get)
    best_score = min(round(intent_scores[best_intent], 2), 0.99)

    if best_score < 0.15:
        return "fallback", best_score, prep
    return best_intent, best_score, prep


def generate_chat_response(student_id, user_message):
    student = get_student_enriched(student_id)
    if not student:
        return None

    intent, confidence, prep = identify_intent(user_message)
    tasks = get_student_tasks(student_id)
    prediction = predict_student_completion(student)
    risk = assess_student_risk(student)
    recs = generate_recommendations(student_id)
    timeline = generate_daily_timeline(student_id)

    completed_list = [t for t in tasks if t["status"] == "Completed"]
    pending_list = [t for t in tasks if t["status"] != "Completed"]
    first_name = student["name"].split()[0]

    quick_actions = []

    if intent == "completion_status":
        response = (
            f"Hi {first_name}, you have completed {student['completed_tasks']} out of "
            f"{student['total_tasks']} internship tasks ({student['completion_percentage']}%). "
            f"Currently you have {student['review_tasks']} task(s) in Review, "
            f"{student['in_progress_tasks']} In Progress, and {student['not_started_tasks']} Not Started, "
            f"with {student['total_hours_spent']} total hours logged."
        )
        quick_actions = ["What should I complete today?", "What is my completion prediction?"]

    elif intent == "remaining_tasks":
        if not pending_list:
            response = (
                f"Amazing work, {first_name}! You have 0 remaining tasks — all 10 tasks are Completed."
            )
            quick_actions = ["Generate my progress report."]
        else:
            names = ", ".join(
                f"{t['task_number']}. {t['task_name']} ({t['status']})"
                for t in pending_list
            )
            response = (
                f"You have {len(pending_list)} remaining task(s) across {student['days_remaining']} "
                f"available day(s): {names}."
            )
            quick_actions = ["What should I complete today?", "Give me a daily schedule."]

    elif intent == "today_focus":
        next_t = recs["next_recommended_task"]
        if not next_t:
            response = (
                f"All tasks are complete, {first_name}! Today's priority is generating and "
                "reviewing your final PDF Progress Report."
            )
            quick_actions = ["Generate my progress report."]
        else:
            response = (
                f"Today you should focus on Task #{next_t['task_number']}: "
                f"{next_t['task_name']} (currently '{next_t['status']}', ~{next_t['estimated_hours']} hrs estimated). "
                f"Recommended pace: ~{max(timeline['recommended_daily_hours'], 1.5)} hrs/day."
            )
            quick_actions = ["Give me a daily schedule.", "Suggest learning resources."]

    elif intent == "prediction":
        response = (
            f"Your AI completion likelihood is **{prediction['likelihood']}** "
            f"({prediction['prediction_percentage']}%). "
            f"Model used: {prediction['model_type']}. "
            f"Key driver: {prediction['factors'][0]['label']} — {prediction['factors'][0]['value']}."
        )
        quick_actions = ["Am I at risk?", "How can I complete my internship?"]

    elif intent == "risk_check":
        response = (
            f"Your current Risk Assessment is **{risk['risk_level']}** "
            f"(Risk Score: {risk['risk_score']}/100). "
            f"Reason: {risk['reason']} "
            f"Recommended action: {risk['recommended_actions'][0]}"
        )
        quick_actions = ["Give me a daily schedule.", "How can I complete my internship?"]

    elif intent == "daily_schedule":
        if not timeline["upcoming_deadlines"]:
            response = "Your internship tasks are 100% completed — no remaining daily targets needed!"
        else:
            top_items = timeline["upcoming_deadlines"][:3]
            plan_lines = " | ".join(
                f"{item['target_date']}: {item['task_name']} ({item['estimated_remaining_hours']}h)"
                for item in top_items
            )
            response = (
                f"Daily Target: {timeline['recommended_daily_tasks']} tasks/day "
                f"(~{max(timeline['recommended_daily_hours'], 1.5)} hrs/day across "
                f"{timeline['available_days']} available days). "
                f"Upcoming milestones: {plan_lines}."
            )
        quick_actions = ["What should I complete today?", "Generate my progress report."]

    elif intent == "completion_guidance":
        top_recs = " ".join(
            f"({i + 1}) {r['title']}: {r['description']}"
            for i, r in enumerate(recs["recommendations"][:3])
        )
        response = (
            f"Personalized plan for your {recs['progress_tier']} stage ({student['completion_percentage']}%): "
            f"{top_recs}"
        )
        quick_actions = ["What is my completion prediction?", "Give me a daily schedule."]

    elif intent == "progress_report":
        response = (
            f"Your individual Progress Report for {student['name']} ({student['student_id']}) is ready! "
            f"It includes your {student['completion_percentage']}% completion summary, "
            f"{prediction['likelihood']} ({prediction['prediction_percentage']}%) prediction, "
            f"{risk['risk_level']} assessment, and daily schedule. "
            "Use the 'Download PDF Report' button below or visit the Reports tab."
        )
        quick_actions = ["How much of my internship is completed?"]

    elif intent == "resources":
        res_list = recs["learning_resources"][:3]
        if res_list:
            formatted = " | ".join(
                f"{r['title']} ({r['type']}, {r['duration']} for {r['for_task']})"
                for r in res_list
            )
            response = f"Recommended learning resources for your current modules: {formatted}."
        else:
            response = "All modules are completed! Review documentation for your final showcase."
        quick_actions = ["What should I complete today?"]

    elif intent == "greeting":
        response = (
            f"Hello {first_name}! I am your AI Internship Completion Advisor for {student['department']}. "
            f"You are currently at {student['completion_percentage']}% completion ({risk['risk_level']}). "
            "Ask me about your progress, remaining tasks, daily schedule, risk status, or PDF report!"
        )
        quick_actions = [
            "How much of my internship is completed?",
            "What should I complete today?",
            "Am I at risk?",
            "Give me a daily schedule.",
        ]

    else:
        response = (
            f"I analyzed your query for {student['name']} ({student['completion_percentage']}% done, "
            f"{student['pending_tasks']} tasks left, {risk['risk_level']}). "
            "Try asking about your completion percentage, remaining tasks, daily schedule, AI prediction, risk level, or PDF report."
        )
        quick_actions = [
            "How many tasks are remaining?",
            "What is my completion prediction?",
            "Give me a daily schedule.",
        ]

    return {
        "student_id": student_id,
        "student_name": student["name"],
        "intent": intent,
        "confidence": confidence,
        "nlp_pipeline": {
            "tokens": prep["tokens"],
            "stopwords_removed": prep["filtered_tokens"],
            "lemmatized_tokens": prep["lemmatized_tokens"],
        },
        "response": response,
        "quick_actions": quick_actions,
        "report_download_url": f"/api/report/{student_id}?format=pdf"
        if intent == "progress_report"
        else None,
        "timestamp": datetime.now().strftime("%H:%M"),
    }
