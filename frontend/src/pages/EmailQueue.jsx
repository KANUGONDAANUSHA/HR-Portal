import { useEffect, useState } from "react";
import API from "../api/api";

export default function EmailQueue() {
  const [summary, setSummary] = useState({
    scheduled: 0,
    sent: 0,
    delivered: 0,
    failed: 0,
  });

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadQueue = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/api/email-queue");

      setSummary(
        res.data?.summary || {
          scheduled: 0,
          sent: 0,
          delivered: 0,
          failed: 0,
        }
      );

      setLogs(Array.isArray(res.data?.logs) ? res.data.logs : []);
    } catch (err) {
      console.error("EMAIL QUEUE ERROR:", err);
      setError(err?.response?.data?.error || "Failed to load email queue");
      setSummary({
        scheduled: 0,
        sent: 0,
        delivered: 0,
        failed: 0,
      });
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <div>
          <h1 style={styles.title}>Email Queue</h1>
          <p style={styles.subtitle}>Track scheduled and sent emails</p>
        </div>

        <button style={styles.refreshBtn} onClick={loadQueue}>
          Refresh
        </button>
      </div>

      {error ? <div style={styles.errorBox}>{error}</div> : null}

      <div style={styles.cards}>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Scheduled</h3>
          <p style={styles.cardValue}>{summary.scheduled}</p>
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Sent</h3>
          <p style={styles.cardValue}>{summary.sent}</p>
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Delivered</h3>
          <p style={styles.cardValue}>{summary.delivered}</p>
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Failed</h3>
          <p style={styles.cardValue}>{summary.failed}</p>
        </div>
      </div>

      <div style={styles.historyBox}>
        <h2 style={styles.historyTitle}>Queue History</h2>

        {loading ? (
          <p style={styles.emptyText}>Loading...</p>
        ) : logs.length === 0 ? (
          <p style={styles.emptyText}>No email logs found</p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>To</th>
                  <th style={styles.th}>Subject</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Scheduled At</th>
                  <th style={styles.th}>Created At</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((item) => (
                  <tr key={item.id}>
                    <td style={styles.td}>{item.to || "-"}</td>
                    <td style={styles.td}>{item.subject || "-"}</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.statusBadge,
                          ...(item.status === "failed"
                            ? styles.failed
                            : item.status === "delivered"
                            ? styles.delivered
                            : item.status === "sent"
                            ? styles.sent
                            : styles.scheduled),
                        }}
                      >
                        {item.status || "-"}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {item.scheduledAt
                        ? new Date(item.scheduledAt).toLocaleString()
                        : "-"}
                    </td>
                    <td style={styles.td}>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "30px",
    background: "#f4f1eb",
    minHeight: "100vh",
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "24px",
    flexWrap: "wrap",
    gap: "12px",
  },
  title: {
    fontSize: "48px",
    fontWeight: "800",
    color: "#8b3c00",
    margin: 0,
  },
  subtitle: {
    fontSize: "18px",
    color: "#67728a",
    marginTop: "8px",
  },
  refreshBtn: {
    background: "#4f5ef7",
    color: "#fff",
    border: "none",
    borderRadius: "18px",
    padding: "18px 30px",
    fontSize: "18px",
    fontWeight: "700",
    cursor: "pointer",
  },
  errorBox: {
    background: "#cf2e2e",
    color: "#fff",
    padding: "18px 24px",
    borderRadius: "20px",
    fontSize: "18px",
    fontWeight: "700",
    marginBottom: "24px",
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "24px",
    marginBottom: "30px",
  },
  card: {
    background: "#fff",
    borderRadius: "26px",
    padding: "30px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
    textAlign: "center",
  },
  cardTitle: {
    fontSize: "22px",
    color: "#344054",
    marginBottom: "18px",
  },
  cardValue: {
    fontSize: "56px",
    fontWeight: "800",
    color: "#101828",
    margin: 0,
  },
  historyBox: {
    background: "#fff",
    borderRadius: "26px",
    padding: "30px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
  },
  historyTitle: {
    fontSize: "28px",
    fontWeight: "800",
    marginBottom: "24px",
    color: "#2b1b12",
  },
  emptyText: {
    color: "#667085",
    fontSize: "18px",
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    textAlign: "left",
    padding: "14px",
    borderBottom: "1px solid #e5e7eb",
    color: "#344054",
    fontSize: "15px",
  },
  td: {
    padding: "14px",
    borderBottom: "1px solid #f0f2f5",
    color: "#101828",
    fontSize: "14px",
  },
  statusBadge: {
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "700",
    textTransform: "capitalize",
    display: "inline-block",
  },
  scheduled: {
    background: "#fff4cc",
    color: "#946200",
  },
  sent: {
    background: "#dbeafe",
    color: "#1d4ed8",
  },
  delivered: {
    background: "#dcfce7",
    color: "#15803d",
  },
  failed: {
    background: "#fee2e2",
    color: "#b91c1c",
  },
};