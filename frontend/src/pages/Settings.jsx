import { useEffect, useState } from "react";
import API from "../api/api";

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    companyName: "",
    supportEmail: "",
    senderName: "",
    birthdayEnabled: true,
    anniversaryEnabled: true,
    welcomeEnabled: true,
    dailyCronTime: "09:00",
    theme: "brown",
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const res = await API.get("/api/settings");
      const data = res?.data?.data;

      if (data) {
        setForm({
          companyName: data.companyName || "",
          supportEmail: data.supportEmail || "",
          senderName: data.senderName || "",
          birthdayEnabled: Boolean(data.birthdayEnabled),
          anniversaryEnabled: Boolean(data.anniversaryEnabled),
          welcomeEnabled: Boolean(data.welcomeEnabled),
          dailyCronTime: data.dailyCronTime || "09:00",
          theme: data.theme || "brown",
        });
      }
    } catch (err) {
      console.error("LOAD SETTINGS ERROR:", err);
      setError(err?.response?.data?.error || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        companyName: form.companyName,
        supportEmail: form.supportEmail,
        senderName: form.senderName,
        birthdayEnabled: form.birthdayEnabled,
        anniversaryEnabled: form.anniversaryEnabled,
        welcomeEnabled: form.welcomeEnabled,
        dailyCronTime: form.dailyCronTime,
        theme: form.theme,
      };

      const res = await API.post("/api/settings", payload);

      if (res?.data?.data) {
        const saved = res.data.data;
        setForm({
          companyName: saved.companyName || "",
          supportEmail: saved.supportEmail || "",
          senderName: saved.senderName || "",
          birthdayEnabled: Boolean(saved.birthdayEnabled),
          anniversaryEnabled: Boolean(saved.anniversaryEnabled),
          welcomeEnabled: Boolean(saved.welcomeEnabled),
          dailyCronTime: saved.dailyCronTime || "09:00",
          theme: saved.theme || "brown",
        });
      }

      setSuccess(res?.data?.message || "Settings saved successfully");
    } catch (err) {
      console.error("SAVE SETTINGS ERROR:", err);
      setError(err?.response?.data?.error || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.heading}>Settings</h1>
          <p style={styles.subHeading}>
            Save daily message time and portal preferences
          </p>

          {error ? <div style={styles.errorBox}>{error}</div> : null}
          {success ? <div style={styles.successBox}>{success}</div> : null}

          {loading ? (
            <p style={styles.loadingText}>Loading settings...</p>
          ) : (
            <form onSubmit={handleSave} style={styles.form}>
              <div style={styles.section}>
                <h2 style={styles.sectionTitle}>Company Settings</h2>

                <input
                  type="text"
                  name="companyName"
                  placeholder="Company Name"
                  value={form.companyName}
                  onChange={handleChange}
                  style={styles.input}
                />

                <input
                  type="email"
                  name="supportEmail"
                  placeholder="Support Email"
                  value={form.supportEmail}
                  onChange={handleChange}
                  style={styles.input}
                />

                <input
                  type="text"
                  name="senderName"
                  placeholder="Sender Name"
                  value={form.senderName}
                  onChange={handleChange}
                  style={styles.input}
                />
              </div>

              <div style={styles.section}>
                <h2 style={styles.sectionTitle}>Automation</h2>

                <div style={styles.checkboxRow}>
                  <label style={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      name="birthdayEnabled"
                      checked={form.birthdayEnabled}
                      onChange={handleChange}
                    />
                    <span>Enable Birthday Messages</span>
                  </label>

                  <label style={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      name="anniversaryEnabled"
                      checked={form.anniversaryEnabled}
                      onChange={handleChange}
                    />
                    <span>Enable Anniversary Messages</span>
                  </label>

                  <label style={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      name="welcomeEnabled"
                      checked={form.welcomeEnabled}
                      onChange={handleChange}
                    />
                    <span>Enable Welcome Messages</span>
                  </label>
                </div>

                <div style={styles.timeBlock}>
                  <label style={styles.timeLabel}>Daily Message Time</label>
                  <input
                    type="time"
                    name="dailyCronTime"
                    value={form.dailyCronTime}
                    onChange={handleChange}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.section}>
                <h2 style={styles.sectionTitle}>Theme</h2>

                <select
                  name="theme"
                  value={form.theme}
                  onChange={handleChange}
                  style={styles.input}
                >
                  <option value="brown">Brown</option>
                  <option value="blue">Blue</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <button type="submit" style={styles.saveBtn} disabled={saving}>
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </form>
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
    maxWidth: "900px",
  },
  card: {
    background: "#fffdf9",
    border: "1px solid #e7d7bf",
    borderRadius: "22px",
    padding: "24px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.05)",
  },
  heading: {
    margin: 0,
    fontSize: "34px",
    color: "#3a2818",
    fontWeight: 800,
  },
  subHeading: {
    margin: "8px 0 20px",
    fontSize: "16px",
    color: "#7a6857",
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
  loadingText: {
    fontSize: "16px",
    color: "#7a6857",
  },
  form: {
    display: "grid",
    gap: "18px",
  },
  section: {
    display: "grid",
    gap: "14px",
    padding: "18px",
    border: "1px solid #eadcc3",
    borderRadius: "18px",
    background: "#fff",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "22px",
    color: "#3a2818",
    fontWeight: 800,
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
  checkboxRow: {
    display: "grid",
    gap: "12px",
  },
  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "16px",
    color: "#3d2b1f",
    fontWeight: 600,
  },
  timeBlock: {
    display: "grid",
    gap: "8px",
  },
  timeLabel: {
    fontSize: "16px",
    color: "#6f6256",
    fontWeight: 700,
  },
  saveBtn: {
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
};