import React, { useEffect, useState, useCallback } from "react";
import { api } from "./api";
import Sidebar from "./components/Sidebar";
import TopHeader from "./components/TopHeader";
import StudentModal from "./components/StudentModal";

import DashboardPage from "./pages/DashboardPage";
import StudentsPage from "./pages/StudentsPage";
import ProgressPage from "./pages/ProgressPage";
import PredictionRiskPage from "./pages/PredictionRiskPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import ChatbotPage from "./pages/ChatbotPage";
import TimelinePage from "./pages/TimelinePage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [students, setStudents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("STU004");
  const [globalError, setGlobalError] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: "add",
    student: null,
  });

  const refreshAll = useCallback(async () => {
    try {
      const [dashRes, studentsRes, notifRes] = await Promise.all([
        api.getDashboard(),
        api.getStudents(),
        api.getNotifications(),
      ]);
      setDashboard(dashRes);
      const list = studentsRes.students || [];
      setStudents(list);
      setNotifications(notifRes.notifications || []);
      if (list.length > 0 && !list.some((s) => s.student_id === selectedStudentId)) {
        setSelectedStudentId(list[0].student_id);
      }
      setGlobalError("");
    } catch (err) {
      setGlobalError(
        `Backend API connection error: ${err.message}. Ensure Flask is running on port 5000.`
      );
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleSaveStudent = async (formPayload) => {
    if (modalState.mode === "edit" && modalState.student) {
      await api.updateStudent(modalState.student.student_id, formPayload);
    } else {
      const created = await api.createStudent(formPayload);
      if (created?.student?.student_id) {
        setSelectedStudentId(created.student.student_id);
      }
    }
    await refreshAll();
  };

  const handleDownloadPdf = async (studentId) => {
    try {
      await api.downloadReportPdf(studentId);
    } catch (err) {
      setGlobalError(err.message);
    }
  };

  const renderPage = () => {
    if (loading) {
      return <div className="loading-state">Connecting to AI Internship Advisor...</div>;
    }

    switch (activePage) {
      case "dashboard":
        return (
          <DashboardPage
            dashboard={dashboard}
            activeStudentId={selectedStudentId}
            onNavigate={setActivePage}
            onOpenAddStudent={() =>
              setModalState({ isOpen: true, mode: "add", student: null })
            }
            onSelectStudent={setSelectedStudentId}
            onDownloadPdf={handleDownloadPdf}
          />
        );
      case "students":
        return (
          <StudentsPage
            students={students}
            onOpenAdd={() =>
              setModalState({ isOpen: true, mode: "add", student: null })
            }
            onOpenEdit={(student) =>
              setModalState({ isOpen: true, mode: "edit", student })
            }
            onSelectStudent={setSelectedStudentId}
            onNavigate={setActivePage}
          />
        );
      case "progress":
        return (
          <ProgressPage
            studentId={selectedStudentId}
            onDataUpdated={refreshAll}
          />
        );
      case "prediction-risk":
        return (
          <PredictionRiskPage
            studentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onNavigate={setActivePage}
          />
        );
      case "recommendations":
        return (
          <RecommendationsPage
            studentId={selectedStudentId}
            onNavigate={setActivePage}
            onDownloadPdf={handleDownloadPdf}
          />
        );
      case "chatbot":
        return (
          <ChatbotPage
            studentId={selectedStudentId}
            students={students}
            onDownloadPdf={handleDownloadPdf}
          />
        );
      case "timeline":
        return <TimelinePage studentId={selectedStudentId} />;
      case "reports":
        return (
          <ReportsPage
            studentId={selectedStudentId}
            onDownloadPdf={handleDownloadPdf}
          />
        );
      case "profile":
        return (
          <ProfilePage
            students={students}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onNavigate={setActivePage}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-wrapper">
        <TopHeader
          activePage={activePage}
          students={students}
          selectedStudentId={selectedStudentId}
          onSelectStudent={setSelectedStudentId}
          notifications={notifications}
          onOpenMobileMenu={() => setSidebarOpen(true)}
          onNavigate={setActivePage}
        />

        <main className="page-content">
          {globalError && <div className="alert alert-error">{globalError}</div>}
          {renderPage()}
        </main>
      </div>

      <StudentModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        student={modalState.student}
        onClose={() => setModalState({ isOpen: false, mode: "add", student: null })}
        onSave={handleSaveStudent}
      />
    </div>
  );
}
