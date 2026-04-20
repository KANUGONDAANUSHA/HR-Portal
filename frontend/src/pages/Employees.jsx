import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import API from "../api/api";

const initialForm = {
  employeeId: "",
  name: "",
  email: "",
  department: "",
  designation: "",
  dateOfBirth: "",
  joiningDate: "",
};

function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_\s-]+/g, "");
}

function excelDateToYYYYMMDD(value) {
  if (!value) return "";

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return "";
    const yyyy = parsed.y;
    const mm = String(parsed.m).padStart(2, "0");
    const dd = String(parsed.d).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function cleanValue(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function getHeaderMap(headers) {
  const map = {};

  headers.forEach((header, index) => {
    const h = normalizeHeader(header);

    if (
      ["employeeid", "empid", "id", "staffid", "employeecode"].includes(h)
    ) {
      map.employeeId = index;
    }

    if (["name", "employeename", "fullname", "staffname"].includes(h)) {
      map.name = index;
    }

    if (["email", "emailid", "mail", "employeeemail"].includes(h)) {
      map.email = index;
    }

    if (["department", "dept"].includes(h)) {
      map.department = index;
    }

    if (["designation", "role", "position", "jobtitle"].includes(h)) {
      map.designation = index;
    }

    if (
      ["dateofbirth", "dob", "birthdate", "birthday"].includes(h)
    ) {
      map.dateOfBirth = index;
    }

    if (
      ["joiningdate", "dateofjoining", "doj", "joindate"].includes(h)
    ) {
      map.joiningDate = index;
    }
  });

  return map;
}

function findHeaderRow(rows) {
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i] || [];
    const normalized = row.map((cell) => normalizeHeader(cell));

    const hasName = normalized.includes("name") || normalized.includes("employeename");
    const hasEmail = normalized.includes("email") || normalized.includes("emailid");
    const hasEmployeeId =
      normalized.includes("employeeid") ||
      normalized.includes("empid") ||
      normalized.includes("id");

    if (hasName && (hasEmail || hasEmployeeId)) {
      return i;
    }
  }
  return -1;
}

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previewRows, setPreviewRows] = useState([]);

  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/api/employees");
      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];

      setEmployees(data);
    } catch (err) {
      console.error("LOAD EMPLOYEES ERROR:", err);
      setError("Failed to load employees");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setError("");
      setMessage("");

      const payload = {
        employeeId: form.employeeId || null,
        name: form.name,
        email: form.email,
        department: form.department || null,
        designation: form.designation || null,
        dateOfBirth: form.dateOfBirth || null,
        joiningDate: form.joiningDate || null,
      };

      if (editingId) {
        await API.put(`/api/employees/${editingId}`, payload);
        setMessage("Employee updated successfully");
      } else {
        await API.post("/api/employees", payload);
        setMessage("Employee added successfully");
      }

      setForm(initialForm);
      setEditingId(null);
      loadEmployees();
    } catch (err) {
      console.error("SAVE EMPLOYEE ERROR:", err);
      setError(err?.response?.data?.error || "Failed to save employee");
    }
  }

  function handleEdit(emp) {
    setEditingId(emp.id);
    setForm({
      employeeId: emp.employeeId || "",
      name: emp.name || "",
      email: emp.email || "",
      department: emp.department || "",
      designation: emp.designation || "",
      dateOfBirth: emp.dateOfBirth
        ? String(emp.dateOfBirth).slice(0, 10)
        : "",
      joiningDate: emp.joiningDate
        ? String(emp.joiningDate).slice(0, 10)
        : "",
    });
    setMessage("");
    setError("");
  }

  async function handleDelete(id) {
    try {
      setError("");
      setMessage("");

      await API.delete(`/api/employees/${id}`);
      setMessage("Employee deleted successfully");
      loadEmployees();
    } catch (err) {
      console.error("DELETE EMPLOYEE ERROR:", err);
      setError(err?.response?.data?.error || "Failed to delete employee");
    }
  }

  async function handleImportExcel(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setError("");
    setMessage("");
    setPreviewRows([]);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      if (!firstSheet) {
        setError("No sheet found in Excel file");
        return;
      }

      const rows = XLSX.utils.sheet_to_json(firstSheet, {
        header: 1,
        defval: "",
        blankrows: false,
      });

      const nonEmptyRows = rows.filter((row) =>
        Array.isArray(row) &&
        row.some((cell) => String(cell ?? "").trim() !== "")
      );

      if (!nonEmptyRows.length) {
        setError("Excel file is empty");
        return;
      }

      const headerRowIndex = findHeaderRow(nonEmptyRows);

      if (headerRowIndex === -1) {
        setError(
          "Header row not found. Use columns like employeeId, name, email, department, designation, dateOfBirth, joiningDate"
        );
        return;
      }

      const headers = nonEmptyRows[headerRowIndex];
      const dataRows = nonEmptyRows.slice(headerRowIndex + 1);
      const headerMap = getHeaderMap(headers);

      if (headerMap.name === undefined || headerMap.email === undefined) {
        setError("Excel must contain at least name and email columns");
        return;
      }

      const parsedEmployees = dataRows
        .map((row) => ({
          employeeId:
            headerMap.employeeId !== undefined
              ? cleanValue(row[headerMap.employeeId])
              : "",
          name:
            headerMap.name !== undefined
              ? cleanValue(row[headerMap.name])
              : "",
          email:
            headerMap.email !== undefined
              ? cleanValue(row[headerMap.email]).toLowerCase()
              : "",
          department:
            headerMap.department !== undefined
              ? cleanValue(row[headerMap.department])
              : "",
          designation:
            headerMap.designation !== undefined
              ? cleanValue(row[headerMap.designation])
              : "",
          dateOfBirth:
            headerMap.dateOfBirth !== undefined
              ? excelDateToYYYYMMDD(row[headerMap.dateOfBirth])
              : "",
          joiningDate:
            headerMap.joiningDate !== undefined
              ? excelDateToYYYYMMDD(row[headerMap.joiningDate])
              : "",
        }))
        .filter((emp) => emp.name && emp.email);

      if (!parsedEmployees.length) {
        setError("No valid employee rows found in Excel file");
        return;
      }

      setPreviewRows(parsedEmployees);

      const res = await API.post("/api/employees/import", {
        employees: parsedEmployees,
      });

      setMessage(
        res?.data?.message ||
          `Imported ${parsedEmployees.length} employee(s) successfully`
      );

      await loadEmployees();
      e.target.value = "";
    } catch (err) {
      console.error("IMPORT ERROR:", err);
      setError(err?.response?.data?.error || "Failed to import employees");
    } finally {
      setImporting(false);
    }
  }

  const totalEmployees = useMemo(() => employees.length, [employees]);

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <div>
          <h1 style={styles.heading}>Employees</h1>
          <p style={styles.subHeading}>Manage and import employee records</p>
        </div>

        <div style={styles.countCard}>
          <span style={styles.countLabel}>Total Employees</span>
          <strong style={styles.countValue}>{totalEmployees}</strong>
        </div>
      </div>

      {message ? <div style={styles.successBox}>{message}</div> : null}
      {error ? <div style={styles.errorBox}>{error}</div> : null}

      <div style={styles.topGrid}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>
            {editingId ? "Edit Employee" : "Add Employee"}
          </h2>

          <form onSubmit={handleSubmit} style={styles.form}>
            <input
              name="employeeId"
              placeholder="Employee ID"
              value={form.employeeId}
              onChange={handleChange}
              style={styles.input}
            />
            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              style={styles.input}
              required
            />
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              style={styles.input}
              required
            />
            <input
              name="department"
              placeholder="Department"
              value={form.department}
              onChange={handleChange}
              style={styles.input}
            />
            <input
              name="designation"
              placeholder="Designation"
              value={form.designation}
              onChange={handleChange}
              style={styles.input}
            />
            <div style={styles.twoCol}>
              <div>
                <label style={styles.label}>Date of Birth</label>
                <input
                  name="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                  style={styles.input}
                />
              </div>
              <div>
                <label style={styles.label}>Joining Date</label>
                <input
                  name="joiningDate"
                  type="date"
                  value={form.joiningDate}
                  onChange={handleChange}
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.buttonRow}>
              <button type="submit" style={styles.primaryButton}>
                {editingId ? "Update Employee" : "Add Employee"}
              </button>

              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => {
                  setForm(initialForm);
                  setEditingId(null);
                  setError("");
                  setMessage("");
                }}
              >
                Clear
              </button>
            </div>
          </form>
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Import Employees</h2>
          <p style={styles.noteText}>
            Accepted columns: employeeId, name, email, department, designation,
            dateOfBirth, joiningDate
          </p>

          <label style={styles.importBox}>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportExcel}
              style={{ display: "none" }}
            />
            <span>
              {importing ? "Importing..." : "Choose Excel File"}
            </span>
          </label>

          <div style={styles.formatBox}>
            <strong>Excel format example:</strong>
            <div style={styles.codeBox}>
              employeeId | name | email | department | designation |
              dateOfBirth | joiningDate
            </div>
          </div>

          {previewRows.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 style={styles.previewTitle}>
                Preview ({previewRows.length} row(s))
              </h3>
              <div style={styles.previewTableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Employee ID</th>
                      <th style={styles.th}>Name</th>
                      <th style={styles.th}>Email</th>
                      <th style={styles.th}>Department</th>
                      <th style={styles.th}>Designation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.slice(0, 5).map((row, index) => (
                      <tr key={`${row.email}-${index}`}>
                        <td style={styles.td}>{row.employeeId || "-"}</td>
                        <td style={styles.td}>{row.name}</td>
                        <td style={styles.td}>{row.email}</td>
                        <td style={styles.td}>{row.department || "-"}</td>
                        <td style={styles.td}>{row.designation || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={styles.card}>
        <h2 style={styles.cardTitle}>Employee List</h2>

        {loading ? (
          <p style={styles.noteText}>Loading employees...</p>
        ) : employees.length === 0 ? (
          <p style={styles.noteText}>No employees found</p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Employee ID</th>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Department</th>
                  <th style={styles.th}>Designation</th>
                  <th style={styles.th}>DOB</th>
                  <th style={styles.th}>Joining Date</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td style={styles.td}>{emp.employeeId || "-"}</td>
                    <td style={styles.td}>{emp.name}</td>
                    <td style={styles.td}>{emp.email}</td>
                    <td style={styles.td}>{emp.department || "-"}</td>
                    <td style={styles.td}>{emp.designation || "-"}</td>
                    <td style={styles.td}>
                      {emp.dateOfBirth ? String(emp.dateOfBirth).slice(0, 10) : "-"}
                    </td>
                    <td style={styles.td}>
                      {emp.joiningDate ? String(emp.joiningDate).slice(0, 10) : "-"}
                    </td>
                    <td style={styles.td}>
                      <div style={styles.actionRow}>
                        <button
                          style={styles.editButton}
                          onClick={() => handleEdit(emp)}
                        >
                          Edit
                        </button>
                        <button
                          style={styles.deleteButton}
                          onClick={() => handleDelete(emp.id)}
                        >
                          Delete
                        </button>
                      </div>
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
  page: {
    padding: "24px",
    background: "#f7f4ee",
    minHeight: "100vh",
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    marginBottom: "20px",
    flexWrap: "wrap",
  },
  heading: {
    margin: 0,
    fontSize: "30px",
    color: "#3b2a1a",
  },
  subHeading: {
    margin: "6px 0 0",
    color: "#7b6a58",
  },
  countCard: {
    background: "#fff8ee",
    border: "1px solid #eadbc8",
    borderRadius: "16px",
    padding: "14px 18px",
    minWidth: "180px",
  },
  countLabel: {
    display: "block",
    color: "#8b6b3f",
    fontSize: "14px",
    marginBottom: "4px",
  },
  countValue: {
    fontSize: "26px",
    color: "#2e2218",
  },
  topGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
    marginBottom: "20px",
  },
  card: {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "20px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
    border: "1px solid #f0e6d8",
  },
  cardTitle: {
    margin: "0 0 16px",
    color: "#3b2a1a",
  },
  form: {
    display: "grid",
    gap: "12px",
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    border: "1px solid #d9c7b0",
    outline: "none",
    fontSize: "14px",
    boxSizing: "border-box",
  },
  label: {
    display: "block",
    marginBottom: "6px",
    color: "#6b5845",
    fontSize: "14px",
  },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
  },
  buttonRow: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  primaryButton: {
    background: "#c7782a",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: "600",
  },
  secondaryButton: {
    background: "#ece4d8",
    color: "#4d3928",
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: "600",
  },
  importBox: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "14px 18px",
    borderRadius: "12px",
    background: "#1f6feb",
    color: "#fff",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "8px",
  },
  formatBox: {
    marginTop: "16px",
  },
  codeBox: {
    marginTop: "8px",
    background: "#f7f1e8",
    border: "1px solid #eadbc8",
    borderRadius: "12px",
    padding: "12px",
    color: "#5e4b38",
    lineHeight: 1.6,
  },
  successBox: {
    background: "#1f9d46",
    color: "#fff",
    padding: "14px 16px",
    borderRadius: "12px",
    marginBottom: "16px",
    fontWeight: "600",
  },
  errorBox: {
    background: "#c62828",
    color: "#fff",
    padding: "14px 16px",
    borderRadius: "12px",
    marginBottom: "16px",
    fontWeight: "600",
  },
  noteText: {
    color: "#6e6255",
    margin: 0,
  },
  previewTitle: {
    margin: "0 0 10px",
    color: "#3b2a1a",
  },
  previewTableWrap: {
    overflowX: "auto",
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
    padding: "12px",
    background: "#f7f1e8",
    color: "#4d3928",
    borderBottom: "1px solid #e6d7c4",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px",
    borderBottom: "1px solid #f0e6d8",
    color: "#423225",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },
  actionRow: {
    display: "flex",
    gap: "8px",
  },
  editButton: {
    background: "#f0a53a",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  deleteButton: {
    background: "#d64545",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    padding: "8px 12px",
    cursor: "pointer",
  },
};