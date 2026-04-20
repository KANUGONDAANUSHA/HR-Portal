import { useState } from "react";
import API from "../api/api";

export default function EmailCenter() {
  const [form, setForm] = useState({
    to: "",
    subject: "",
    message: "",
    scheduledAt: "",
  });

  const [mode, setMode] = useState("send");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const resetForm = () => {
    setForm({
      to: "",
      subject: "",
      message: "",
      scheduledAt: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMsg("");
      setIsError(false);

      if (mode === "send") {
        const res = await API.post("/api/email/send", {
          to: form.to,
          subject: form.subject,
          message: form.message,
        });

        setMsg(res.data.message || "Email sent successfully");
      } else {
        const res = await API.post("/api/email/schedule", {
          to: form.to,
          subject: form.subject,
          message: form.message,
          scheduledAt: form.scheduledAt,
        });

        setMsg(
          res.data.message ||
            `Email scheduled successfully for ${form.scheduledAt}`
        );
      }

      resetForm();
    } catch (error) {
      setIsError(true);
      setMsg(error?.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Email Center</h1>

        <div style={styles.modeWrap}>
          <button
            type="button"
            onClick={() => setMode("send")}
            style={{
              ...styles.modeBtn,
              ...(mode === "send" ? styles.activeBtn : {}),
            }}
          >
            Send Now
          </button>

          <button
            type="button"
            onClick={() => setMode("schedule")}
            style={{
              ...styles.modeBtn,
              ...(mode === "schedule" ? styles.activeBtn : {}),
            }}
          >
            Schedule
          </button>
        </div>

        {msg ? (
          <div style={isError ? styles.errorBox : styles.successBox}>{msg}</div>
        ) : null}

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="email"
            name="to"
            placeholder="Recipient Email"
            value={form.to}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <input
            type="text"
            name="subject"
            placeholder="Subject"
            value={form.subject}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <textarea
            name="message"
            placeholder="Message"
            value={form.message}
            onChange={handleChange}
            style={styles.textarea}
            required
          />

          {mode === "schedule" && (
            <input
              type="datetime-local"
              name="scheduledAt"
              value={form.scheduledAt}
              onChange={handleChange}
              style={styles.input}
              required
            />
          )}

          <button type="submit" style={styles.submitBtn} disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "send"
              ? "Send Email"
              : "Schedule Email"}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    padding: "24px",
    background: "#f6f3ed",
    minHeight: "100vh",
  },
  card: {
    background: "#fff",
    borderRadius: "20px",
    padding: "24px",
    maxWidth: "720px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
  },
  heading: {
    margin: "0 0 20px",
    fontSize: "30px",
    color: "#3a2818",
  },
  modeWrap: {
    display: "flex",
    gap: "12px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
  modeBtn: {
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    fontSize: "15px",
    fontWeight: 700,
    cursor: "pointer",
    background: "#e7e7e7",
  },
  activeBtn: {
    background: "#4263eb",
    color: "#fff",
  },
  successBox: {
    marginBottom: "14px",
    padding: "12px 14px",
    borderRadius: "12px",
    background: "#d1f5dd",
    color: "#166534",
    fontWeight: 600,
  },
  errorBox: {
    marginBottom: "14px",
    padding: "12px 14px",
    borderRadius: "12px",
    background: "#fee2e2",
    color: "#b91c1c",
    fontWeight: 600,
  },
  form: {
    display: "grid",
    gap: "14px",
  },
  input: {
    height: "48px",
    borderRadius: "12px",
    border: "1px solid #d4c4a8",
    padding: "0 14px",
    fontSize: "15px",
  },
  textarea: {
    minHeight: "140px",
    borderRadius: "12px",
    border: "1px solid #d4c4a8",
    padding: "14px",
    fontSize: "15px",
    resize: "vertical",
  },
  submitBtn: {
    border: "none",
    borderRadius: "12px",
    height: "50px",
    background: "#4263eb",
    color: "#fff",
    fontSize: "16px",
    fontWeight: 700,
    cursor: "pointer",
  },
};