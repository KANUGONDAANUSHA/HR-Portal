import prisma from "../config/db.js";
import { createTransporter } from "../config/mailer.js";

export async function runAutoEmailJob() {
  const today = new Date();

  const transporter = createTransporter();

  if (!transporter) {
    console.log("SMTP not configured");
    return;
  }

  // 🎂 Birthday Emails
  const birthdays = await prisma.employee.findMany({
    where: {
      dateOfBirth: {
        not: null,
      },
    },
  });

  for (const emp of birthdays) {
    const dob = new Date(emp.dateOfBirth);

    if (
      dob.getDate() === today.getDate() &&
      dob.getMonth() === today.getMonth()
    ) {
      console.log("Sending birthday email to:", emp.email);

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: emp.email,
        subject: "🎉 Happy Birthday!",
        text: `Happy Birthday ${emp.name}! 🎂`,
      });
    }
  }

  // 🎉 Anniversary Emails
  const anniversaries = await prisma.employee.findMany({
    where: {
      joiningDate: {
        not: null,
      },
    },
  });

  for (const emp of anniversaries) {
    const doj = new Date(emp.joiningDate);

    if (
      doj.getDate() === today.getDate() &&
      doj.getMonth() === today.getMonth()
    ) {
      console.log("Sending anniversary email to:", emp.email);

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: emp.email,
        subject: "🎉 Work Anniversary!",
        text: `Happy Work Anniversary ${emp.name}! 🎉`,
      });
    }
  }
}