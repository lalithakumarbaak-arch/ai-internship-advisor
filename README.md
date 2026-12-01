# AI Internship Completion Advisor

**Organization:** Data Alcott Systems — AI & Data Science Internship  
**Task ID:** `AI-SS-011`

A full-stack AI-powered web application that tracks student internship progress, predicts completion likelihood, detects at-risk students early, delivers personalized guidance via an NLTK-powered NLP chat assistant, plans daily schedules, and exports individual PDF progress reports — backed entirely by JSON file storage and Python analytics (no SQL database).

---

## Project Structure

```text
ai-internship-advisor/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Charts.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StudentModal.jsx
│   │   │   └── TopHeader.jsx
│   │   ├── pages/
│   │   │   ├── ChatbotPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── PredictionRiskPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── ProgressPage.jsx
│   │   │   ├── RecommendationsPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   └── TimelinePage.jsx
│   │   ├── assets/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   └── utils.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app.py
│   ├── advisor.py
│   ├── prediction.py
│   ├── recommendation.py
│   ├── chatbot.py
│   ├── report.py
│   ├── data/
│   │   ├── students.json
│   │   └── progress.json
│   └── requirements.txt
│
└── README.md
```

---

## Key Features

- **Executive Dashboard:** KPI metrics (Total Students, Total Tasks, Completed Tasks, Pending Tasks, Students At Risk, Average Completion %), status donut chart, 10-module completion chart, student performance vs schedule chart, recent activity stream, and quick actions.
- **Student Management:** Add/edit students, search by name or ID, filter by department, view detailed student modals, and auto-provision all 10 standard internship modules for new interns.
- **Progress Tracking:** Update task statuses (`Not Started`, `In Progress`, `Review`, `Completed`), log hours spent, add notes, and automatically recalculate completion percentages.
- **AI Completion Prediction:** Computes likelihood (`High`, `Medium`, `Low`, `Very Low`) and completion percentage using Pandas & NumPy. Uses Scikit-learn `RandomForestClassifier` automatically once `>= 30` labeled historical records are available, and otherwise operates with a transparent rule-based engine (never displaying fabricated ML accuracy).
- **Risk Identification:** Classifies interns into `Low Risk`, `Medium Risk`, or `High Risk` with understandable reasons and concrete recommended actions.
- **Personalized Recommendation Engine:** Generates tier-specific action items, daily reminders, motivational messages, and smart learning resources matched to active/pending tasks.
- **NLP Chat Assistant:** Uses NLTK (`word_tokenize`, `stopwords`, `WordNetLemmatizer`) + Scikit-learn TF-IDF cosine similarity to detect intent and answer student questions from live JSON progress data.
- **Timeline Planner:** Calculates remaining tasks, available days, daily task/hour targets, upcoming deadlines, and a 14-day calendar-style schedule.
- **Progress Reports (PDF):** Live report preview plus downloadable PDF export via `fpdf2`.

---

## Installation & Execution Commands

### 1. Backend Setup (Flask + Python AI/NLP)

```powershell
cd ai-internship-advisor\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -c "import nltk; nltk.download('punkt', download_dir='nltk_data'); nltk.download('punkt_tab', download_dir='nltk_data'); nltk.download('stopwords', download_dir='nltk_data'); nltk.download('wordnet', download_dir='nltk_data'); nltk.download('omw-1.4', download_dir='nltk_data')"
python app.py
```

The Flask API server runs at `http://127.0.0.1:5000`.

### 2. Frontend Setup (React + Vite)

Open a second terminal:

```powershell
cd ai-internship-advisor\frontend
npm install
npm run dev
```

The React application runs at `http://localhost:5173` (and proxies `/api/*` requests to `http://127.0.0.1:5000`).

---

## REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/dashboard` | Cohort KPIs, charts, recent activities, risks & predictions |
| `GET` | `/api/notifications` | Risk, review & completion notifications |
| `GET` | `/api/students` | List/search/filter enriched students |
| `POST` | `/api/students` | Create student & initialize 10 tasks |
| `GET` | `/api/students/<id>` | Full student detail, tasks, prediction, risk, timeline |
| `PUT` | `/api/students/<id>` | Update student metadata |
| `GET` | `/api/progress/<id>` | Student task breakdown |
| `PUT` | `/api/tasks/<id>` | Update task status, hours spent, and notes |
| `GET` | `/api/prediction/<id>` | AI completion prediction for a student |
| `GET` | `/api/risk/<id>` | Risk assessment for a student (`GET /api/risk` for all) |
| `GET` | `/api/recommendations/<id>` | Personalized recommendations, reminders & resources |
| `GET` | `/api/timeline/<id>` | Daily completion schedule & deadlines |
| `POST` | `/api/chat` | NLTK-powered conversational guidance |
| `GET` | `/api/report/<id>` | Report JSON (`?format=pdf` downloads PDF file) |
