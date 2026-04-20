import express from "express";
import { runAutoEmailJob } from "../jobs/autoEmailJob.js";

const router = express.Router();

// ✅ Manual trigger API
router.get("/run-auto-email-now", async (req, res) => {
  try {
    console.log("Manual auto email trigger started...");

    await runAutoEmailJob();

    res.json({
      success: true,
      message: "Auto email job executed successfully",
    });
  } catch (error) {
    console.error("AUTO EMAIL ERROR:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;