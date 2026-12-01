import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, Sparkles, FileDown } from "lucide-react";
import { api } from "../api";

const SAMPLE_QUESTIONS = [
  "How much of my internship is completed?",
  "How many tasks are remaining?",
  "What should I complete today?",
  "What is my completion prediction?",
  "Am I at risk?",
  "Give me a daily schedule.",
  "How can I complete my internship?",
  "Generate my progress report.",
];

export default function ChatbotPage({
  studentId,
  students,
  onDownloadPdf,
}) {
  const activeStudent = students.find((s) => s.student_id === studentId);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showPipeline, setShowPipeline] = useState(true);
  const endRef = useRef(null);

  useEffect(() => {
    setMessages([
      {
        id: "welcome",
        sender: "bot",
        text: `Hi ${
          activeStudent ? activeStudent.name : "there"
        }! I am your NLTK-powered AI Internship Advisor. Ask me anything about your completion percentage, remaining tasks, risk status, daily schedule, or PDF report.`,
        quickActions: SAMPLE_QUESTIONS.slice(0, 4),
        timestamp: "Now",
      },
    ]);
  }, [studentId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setSending(true);

    try {
      const reply = await api.sendChat(studentId, query);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: reply.response,
          intent: reply.intent,
          confidence: reply.confidence,
          nlpPipeline: reply.nlp_pipeline,
          quickActions: reply.quick_actions || [],
          reportDownloadUrl: reply.report_download_url,
          timestamp: reply.timestamp,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "bot",
          text: `Sorry, I couldn't process that request: ${err.message}`,
          timestamp: "Now",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-layout">
      {/* Left Sidebar: Prompts & NLP Settings */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div className="card">
          <div className="card-header" style={{ marginBottom: "10px" }}>
            <div>
              <h3 className="card-title">Suggested Queries</h3>
              <p className="card-subtitle">Click to test NLTK intent detection</p>
            </div>
            <Sparkles size={18} color="#7c3aed" />
          </div>

          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              className="prompt-chip"
              onClick={() => sendMessage(q)}
            >
              {q}
            </button>
          ))}
        </div>

        <div className="card">
          <h4 style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "8px" }}>
            NLP Pipeline Inspector
          </h4>
          <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "10px" }}>
            Displays NLTK tokenization, stopword removal, WordNet lemmatization,
            and Scikit-learn TF-IDF intent classification per message.
          </p>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={showPipeline}
              onChange={(e) => setShowPipeline(e.target.checked)}
            />
            Show NLP token breakdown
          </label>
        </div>
      </div>

      {/* Right Chat Window */}
      <div className="card chat-window">
        <div className="card-header" style={{ marginBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              className="brand-icon"
              style={{ width: "36px", height: "36px", borderRadius: "10px" }}
            >
              <Bot size={19} />
            </div>
            <div>
              <h3 className="card-title">AI Internship Guidance Assistant</h3>
              <p className="card-subtitle">
                Context: {activeStudent ? `${activeStudent.name} (${activeStudent.student_id})` : studentId}
              </p>
            </div>
          </div>
          <span className="badge badge-purple">NLTK + TF-IDF Active</span>
        </div>

        <div className="chat-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
              <div style={{ whiteSpace: "pre-line" }}>{msg.text}</div>

              {msg.reportDownloadUrl && (
                <div style={{ marginTop: "10px" }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onDownloadPdf(studentId)}
                  >
                    <FileDown size={14} /> Download PDF Report
                  </button>
                </div>
              )}

              {msg.quickActions && msg.quickActions.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
                  {msg.quickActions.map((act) => (
                    <button
                      key={act}
                      className="btn btn-sm btn-soft"
                      onClick={() => sendMessage(act)}
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}

              {showPipeline && msg.nlpPipeline && (
                <div className="nlp-meta">
                  <div>
                    <strong>Intent:</strong> {msg.intent} (confidence:{" "}
                    {Math.round((msg.confidence || 0) * 100)}%)
                  </div>
                  <div>
                    <strong>Lemmas:</strong>{" "}
                    {msg.nlpPipeline.lemmatized_tokens?.join(", ") || "—"}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          style={{ display: "flex", gap: "10px" }}
        >
          <input
            className="input"
            placeholder="Ask about your progress, risk status, schedule, or PDF report..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={sending || !input.trim()}
          >
            <Send size={16} /> {sending ? "Thinking..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
