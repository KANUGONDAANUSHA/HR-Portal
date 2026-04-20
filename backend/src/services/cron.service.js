import cron from "node-cron";
import prisma from "../config/db.js";
import { runAutoEmailJob } from "./autoEmailService.js";

let currentTask = null;

function convertTimeToCron(time) {
  const [hour, minute] = String(time || "09:00").split(":");
  return `${Number(minute)} ${Number(hour)} * * *`;
}

export async function startCronService() {
  try {
    const settings = await prisma.appSetting.findFirst({
      orderBy: { id: "desc" },
    });

    const selectedTime = settings?.dailyCronTime || "09:00";
    const cronExpression = convertTimeToCron(selectedTime);

    if (currentTask) {
      currentTask.stop();
      currentTask = null;
    }

    console.log("⏰ Starting Email Cron Job...");
    console.log("🕒 Selected Time:", selectedTime);
    console.log("📅 Cron Expression:", cronExpression);

    currentTask = cron.schedule(cronExpression, async () => {
      console.log(`🚀 Auto mail triggered at ${selectedTime}`);
      await runAutoEmailJob();
    });
  } catch (error) {
    console.error("CRON SERVICE ERROR:", error);
  }
}

export async function restartCronService() {
  await startCronService();
}