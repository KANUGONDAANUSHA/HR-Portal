import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error("EMAIL LOG FETCH ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;