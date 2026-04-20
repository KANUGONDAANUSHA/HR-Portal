import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function isSameMonthDay(dateValue, today) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
}

router.get("/", async (req, res) => {
  try {
    const today = new Date();

    const employees = await prisma.employee.findMany();
    const events = await prisma.event.findMany();
    const logs = await prisma.emailLog.findMany();

    const birthdaysToday = employees.filter((e) =>
      isSameMonthDay(e.dateOfBirth, today)
    ).length;

    const anniversariesToday = employees.filter((e) =>
      isSameMonthDay(e.joiningDate, today)
    ).length;

    const eventsToday = events.filter((e) => {
      const d = new Date(e.eventDate);
      return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
    }).length;

    res.json({
      success: true,
      data: {
        totalEmployees: employees.length,
        birthdaysToday,
        anniversariesToday,
        eventsToday,
        totalEmails: logs.length,
        sentEmails: logs.filter((l) => l.status === "sent").length,
        scheduledEmails: logs.filter((l) => l.status === "scheduled").length,
        failedEmails: logs.filter((l) => String(l.status).startsWith("failed")).length,
      },
    });
  } catch (error) {
    console.error("DASHBOARD ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;