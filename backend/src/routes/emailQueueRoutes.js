import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

// GET queue summary + recent logs
router.get("/", async (req, res) => {
  try {
    const [scheduled, sent, delivered, failed, logs] = await Promise.all([
      prisma.emailLog.count({ where: { status: "scheduled" } }),
      prisma.emailLog.count({ where: { status: "sent" } }),
      prisma.emailLog.count({ where: { status: "delivered" } }),
      prisma.emailLog.count({ where: { status: "failed" } }),
      prisma.emailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          employee: true,
        },
      }),
    ]);

    return res.json({
      success: true,
      summary: {
        scheduled,
        sent,
        delivered,
        failed,
      },
      logs,
    });
  } catch (error) {
    console.error("EMAIL QUEUE LOAD ERROR:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to load email queue",
    });
  }
});

export default router;