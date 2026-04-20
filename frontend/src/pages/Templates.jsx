import { useEffect, useState } from "react";
import API from "../api/api";

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    name: "",
    type: "",
    subject: "",
    content: "",
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/api/templates");
      setTemplates(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      console.error("LOAD TEMPLATES ERROR:", err);
      setError(err?.response?.data?.error || "Failed to load templates");
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const resetForm = () => {
    setForm({
      name: "",
      type: "",
      subject: "",
      content: "",
    });
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        type: form.type.trim(),
        subject: form.subject.trim(),
        content: form.content.trim(),
      };

      const res = await API.post("/api/templates", payload);

      setSuccess(res?.data?.message || "Template created successfully");
      resetForm();
      await loadTemplates();
    } catch (err) {
      console.error("CREATE TEMPLATE ERROR:", err);
      setError(err?.response?.data?.error || "Failed to create template");
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      setError("");
      setSuccess("");

      const res = await API.delete(`/api/templates/${id}`);

      setSuccess(res?.data?.message || "Template deleted successfully");
      await loadTemplates();
    } catch (err) {
      console.error("DELETE TEMPLATE ERROR:", err);
      setError(err?.response?.data?.error || "Failed to delete template");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.heading}>Templates</h1>
          <p style={styles.subHeading}>
            Create and manage reusable email templates
          </p>

          {error ? <div style={styles.errorBox}>{error}</div> : null}
          {success ? <div style={styles.successBox}>{success}</div> : null}

          <form onSubmit={handleCreateTemplate} style={styles.form}>
            <input
              type="text"
              name="name"
              placeholder="Template Name"
              value={form.name}
              onChange={handleChange}
              style={styles.input}
              required
            />

            <input
              type="text"
              name="type"
              placeholder="Template Type (example: birthday, anniversary)"
              value={form.type}
              onChange={handleChange}
              style={styles.input}
              required
            />

            <input
              type="text"
              name="subject"
              placeholder="Email Subject"
              value={form.subject}
              onChange={handleChange}
              style={styles.input}
              required
            />

            <textarea
              name="content"
              placeholder="Template Content"
              value={form.content}
              onChange={handleChange}
              style={styles.textarea}
              required
            />

            <button type="submit" style={styles.createBtn}>
              Create Template
            </button>
          </form>
        </div>

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>Saved Templates</h2>

          {loading ? (
            <p style={styles.emptyText}>Loading templates...</p>
          ) : templates.length === 0 ? (
            <p style={styles.emptyText}>No templates created.</p>
          ) : (
            <div style={styles.listWrap}>
              {templates.map((template) => (
                <div key={template.id} style={styles.templateCard}>
                  <div style={styles.templateTop}>
                    <div>
                      <h3 style={styles.templateName}>{template.name}</h3>
                      <p style={styles.templateType}>Type: {template.type}</p>
                    </div>

                    <button
                      style={styles.deleteBtn}
                      onClick={() => handleDeleteTemplate(template.id)}
                    >
                      Delete
                    </button>
                  </div>

                  <div style={styles.templateBlock}>
                    <strong>Subject:</strong> {template.subject}
                  </div>

                  <div style={styles.templateContent}>
                    <strong>Content:</strong>
                    <div style={styles.contentBox}>{template.content}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    padding: "20px",
    background: "#f6f3ed",
    minHeight: "100vh",
    width: "100%",
    overflowX: "hidden",
    boxSizing: "border-box",
  },
  container: {
    width: "100%",
    maxWidth: "100%",
    boxSizing: "border-box",
  },
  card: {
    background: "#fffdf9",
    border: "1px solid #e7d7bf",
    borderRadius: "22px",
    padding: "24px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.05)",
    marginBottom: "22px",
  },
  heading: {
    margin: 0,
    fontSize: "34px",
    color: "#3a2818",
    fontWeight: 800,
  },
  subHeading: {
    margin: "8px 0 18px",
    fontSize: "16px",
    color: "#7a6857",
  },
  sectionTitle: {
    margin: "0 0 18px",
    fontSize: "24px",
    color: "#3a2818",
    fontWeight: 800,
  },
  errorBox: {
    background: "#c92525",
    color: "#fff",
    padding: "14px 18px",
    borderRadius: "14px",
    fontSize: "16px",
    fontWeight: 700,
    marginBottom: "16px",
  },
  successBox: {
    background: "#188754",
    color: "#fff",
    padding: "14px 18px",
    borderRadius: "14px",
    fontSize: "16px",
    fontWeight: 700,
    marginBottom: "16px",
  },
  form: {
    display: "grid",
    gap: "14px",
  },
  input: {
    width: "100%",
    height: "50px",
    borderRadius: "14px",
    border: "1px solid #d8c3a3",
    padding: "0 16px",
    fontSize: "16px",
    outline: "none",
    background: "#fff",
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    minHeight: "220px",
    borderRadius: "16px",
    border: "1px solid #d8c3a3",
    padding: "16px",
    fontSize: "16px",
    outline: "none",
    resize: "vertical",
    background: "#fff",
    boxSizing: "border-box",
    lineHeight: 1.5,
  },
  createBtn: {
    width: "100%",
    height: "56px",
    border: "none",
    borderRadius: "16px",
    background: "#b7862d",
    color: "#fff",
    fontSize: "18px",
    fontWeight: 800,
    cursor: "pointer",
  },
  emptyText: {
    margin: 0,
    fontSize: "16px",
    color: "#8a7a68",
  },
  listWrap: {
    display: "grid",
    gap: "16px",
  },
  templateCard: {
    border: "1px solid #eadcc3",
    borderRadius: "18px",
    padding: "18px",
    background: "#fff",
  },
  templateTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "flex-start",
    flexWrap: "wrap",
    marginBottom: "14px",
  },
  templateName: {
    margin: 0,
    fontSize: "20px",
    color: "#342315",
    fontWeight: 800,
  },
  templateType: {
    margin: "6px 0 0",
    fontSize: "14px",
    color: "#8b6a3d",
    fontWeight: 600,
  },
  templateBlock: {
    fontSize: "15px",
    color: "#3d2b1f",
    marginBottom: "12px",
    lineHeight: 1.5,
  },
  templateContent: {
    fontSize: "15px",
    color: "#3d2b1f",
    lineHeight: 1.5,
  },
  contentBox: {
    marginTop: "8px",
    padding: "14px",
    borderRadius: "12px",
    background: "#faf6ef",
    border: "1px solid #eadcc3",
    whiteSpace: "pre-wrap",
  },
  deleteBtn: {
    border: "none",
    borderRadius: "10px",
    padding: "10px 14px",
    background: "#dc3545",
    color: "#fff",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
  },
};