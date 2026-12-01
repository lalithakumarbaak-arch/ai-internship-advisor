import React from "react";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  BrainCircuit,
  Sparkles,
  MessageSquareText,
  CalendarClock,
  FileText,
  UserCheck,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { id: "students", label: "Student Management", icon: Users, group: "Overview" },
  { id: "progress", label: "Progress Tracking", icon: CheckSquare, group: "Overview" },
  { id: "prediction-risk", label: "AI Prediction & Risk", icon: BrainCircuit, group: "AI Intelligence" },
  { id: "recommendations", label: "Recommendations", icon: Sparkles, group: "AI Intelligence" },
  { id: "chatbot", label: "NLP Chat Assistant", icon: MessageSquareText, group: "AI Intelligence" },
  { id: "timeline", label: "Timeline Planner", icon: CalendarClock, group: "Planning & Reports" },
  { id: "reports", label: "Progress Reports", icon: FileText, group: "Planning & Reports" },
  { id: "profile", label: "Profile & Comparison", icon: UserCheck, group: "Planning & Reports" },
];

export default function Sidebar({ activePage, onSelectPage, isOpen, onClose }) {
  const groups = ["Overview", "AI Intelligence", "Planning & Reports"];

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <BrainCircuit size={22} />
          </div>
          <div className="brand-text" style={{ flex: 1 }}>
            <h1>AI Internship Advisor</h1>
            <span>Completion Intelligence</span>
          </div>
          <button
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {groups.map((group) => (
            <React.Fragment key={group}>
              <div className="nav-section-label">{group}</div>
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${activePage === item.id ? "active" : ""}`}
                    onClick={() => {
                      onSelectPage(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="org-pill">
            <strong>Data Alcott Systems</strong>
            <span>AI &amp; Data Science • Task AI-SS-011</span>
          </div>
        </div>
      </aside>
    </>
  );
}
