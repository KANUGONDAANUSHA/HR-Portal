export function formatDateOnly(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function getYearsOfService(joiningDate) {
  if (!joiningDate) return 0;

  const join = new Date(joiningDate);
  const now = new Date();

  let years = now.getFullYear() - join.getFullYear();

  const hasNotReachedAnniversary =
    now.getMonth() < join.getMonth() ||
    (now.getMonth() === join.getMonth() && now.getDate() < join.getDate());

  if (hasNotReachedAnniversary) {
    years -= 1;
  }

  return years < 0 ? 0 : years;
}

export function fillTemplate(content = "", data = {}) {
  let result = content;

  const variables = {
    employeeName: data.employeeName || "",
    employeeId: data.employeeId || "",
    department: data.department || "",
    designation: data.designation || "",
    email: data.email || "",
    companyName: data.companyName || "Nambiar Builders",
    eventTitle: data.eventTitle || "",
    eventDescription: data.eventDescription || "",
    eventDate: data.eventDate || "",
    yearsOfService: data.yearsOfService || "",
    today: data.today || "",
  };

  Object.keys(variables).forEach((key) => {
    const value = String(variables[key]);
    result = result.replace(new RegExp(`{{\\s*${key}\\s*}}`, "g"), value);
  });

  return result;
}