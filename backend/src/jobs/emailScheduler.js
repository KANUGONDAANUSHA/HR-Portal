import cron from "node-cron";
import prisma from "../config/db.js";
import { sendEmail } from "../utils/mailer.js";
import {
  fillTemplate,
  getYearsOfService,
  formatDateOnly,
} from "../utils/templateEngine.js";

function isSameMonthDay(dateValue, today) {
  if (!dateValue) return false;

  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;

  return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
}

function getStartOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEndOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

async function getSettings() {
  let settings = await prisma.appSetting.findFirst({
    orderBy: { id: "desc" },
  });

  if (!settings) {
    settings = await prisma.appSetting.create({
      data: {
        companyName: "Nambiar Builders",
        supportEmail: "support@nambiarbuilders.com",
        senderName: "Nambiar Builders Pvt Ltd",
        birthdayEnabled: true,
        anniversaryEnabled: true,
        welcomeEnabled: true,
        dailyCronTime: "09:00",
        theme: "brown",
      },
    });
  }

  return settings;
}

async function getTemplate(type, fallbackSubject, fallbackContent) {
  let template = await prisma.template.findUnique({
    where: { type },
  });

  if (!template) {
    template = await prisma.template.create({
      data: {
        name: type,
        type,
        subject: fallbackSubject,
        content: fallbackContent,
      },
    });
    console.log(`Created missing template: ${type}`);
  }

  return template;
}

async function alreadySentToday({ employeeId, type, to }) {
  const existing = await prisma.emailLog.findFirst({
    where: {
      employeeId: employeeId ?? null,
      type,
      to,
      status: "sent",
      sentAt: {
        gte: getStartOfDay(),
        lte: getEndOfDay(),
      },
    },
  });

  return !!existing;
}

async function logScheduledEmail(data) {
  return prisma.emailLog.create({
    data: {
      employeeId: data.employeeId ?? null,
      type: data.type,
      to: data.to,
      subject: data.subject,
      message: data.message,
      status: "scheduled",
      scheduledAt: data.scheduledAt || new Date(),
    },
  });
}

async function markLogAsSent(id) {
  return prisma.emailLog.update({
    where: { id },
    data: {
      status: "sent",
      sentAt: new Date(),
      error: null,
    },
  });
}

async function markLogAsFailed(id, errorMessage) {
  return prisma.emailLog.update({
    where: { id },
    data: {
      status: "failed",
      error: errorMessage || "Unknown error",
    },
  });
}

async function processBirthdays() {
  const settings = await getSettings();
  console.log("Birthday enabled:", settings.birthdayEnabled);

  if (!settings.birthdayEnabled) return;

  const today = new Date();

  const template = await getTemplate(
    "birthday",
    "Happy Birthday {{employeeName}}",
    `<h2>Happy Birthday {{employeeName}} 🎉</h2>
     <p>Wishing you joy, success, and happiness from {{companyName}}.</p>`
  );

  const employees = await prisma.employee.findMany();
  console.log("Total employees:", employees.length);

  const todayBirthdayEmployees = employees.filter(
    (emp) => emp.dateOfBirth && isSameMonthDay(emp.dateOfBirth, today)
  );

  console.log("Today birthday employees:", todayBirthdayEmployees.length);

  for (const emp of todayBirthdayEmployees) {
    console.log(`Checking birthday employee: ${emp.name} - ${emp.email}`);

    const duplicate = await alreadySentToday({
      employeeId: emp.id,
      type: "birthday",
      to: emp.email,
    });

    if (duplicate) {
      console.log(`Birthday already sent today to ${emp.email}`);
      continue;
    }

    const subject = fillTemplate(template.subject, {
      employeeName: emp.name,
      companyName: settings.companyName,
    });

    const message = fillTemplate(template.content, {
      employeeName: emp.name,
      employeeId: emp.employeeId,
      department: emp.department,
      designation: emp.designation,
      email: emp.email,
      companyName: settings.companyName,
      today: formatDateOnly(today),
    });

    const log = await logScheduledEmail({
      employeeId: emp.id,
      type: "birthday",
      to: emp.email,
      subject,
      message,
      scheduledAt: new Date(),
    });

    const result = await sendEmail({
      to: emp.email,
      subject,
      html: message,
    });

    if (result.success) {
      await markLogAsSent(log.id);
      console.log(`🎂 Birthday mail sent to ${emp.email}`);
    } else {
      await markLogAsFailed(log.id, result.error);
      console.log(`❌ Birthday mail failed for ${emp.email}: ${result.error}`);
    }
  }
}

async function processAnniversaries() {
  const settings = await getSettings();
  console.log("Anniversary enabled:", settings.anniversaryEnabled);

  if (!settings.anniversaryEnabled) return;

  const today = new Date();

  const template = await getTemplate(
    "anniversary",
    "Happy Work Anniversary {{employeeName}}",
    `<h2>Happy Work Anniversary {{employeeName}} 🎉</h2>
     <p>Congratulations on completing {{yearsOfService}} years with {{companyName}}.</p>`
  );

  const employees = await prisma.employee.findMany();

  const todayAnniversaryEmployees = employees.filter(
    (emp) => emp.joiningDate && isSameMonthDay(emp.joiningDate, today)
  );

  console.log("Today anniversary employees:", todayAnniversaryEmployees.length);

  for (const emp of todayAnniversaryEmployees) {
    const yearsOfService = getYearsOfService(emp.joiningDate);
    if (yearsOfService <= 0) continue;

    const duplicate = await alreadySentToday({
      employeeId: emp.id,
      type: "anniversary",
      to: emp.email,
    });

    if (duplicate) {
      console.log(`Anniversary already sent today to ${emp.email}`);
      continue;
    }

    const subject = fillTemplate(template.subject, {
      employeeName: emp.name,
      companyName: settings.companyName,
      yearsOfService,
    });

    const message = fillTemplate(template.content, {
      employeeName: emp.name,
      employeeId: emp.employeeId,
      department: emp.department,
      designation: emp.designation,
      email: emp.email,
      companyName: settings.companyName,
      yearsOfService,
      today: formatDateOnly(today),
    });

    const log = await logScheduledEmail({
      employeeId: emp.id,
      type: "anniversary",
      to: emp.email,
      subject,
      message,
      scheduledAt: new Date(),
    });

    const result = await sendEmail({
      to: emp.email,
      subject,
      html: message,
    });

    if (result.success) {
      await markLogAsSent(log.id);
      console.log(`🏆 Anniversary mail sent to ${emp.email}`);
    } else {
      await markLogAsFailed(log.id, result.error);
      console.log(`❌ Anniversary mail failed for ${emp.email}: ${result.error}`);
    }
  }
}

async function processEvents() {
  const today = new Date();
  const settings = await getSettings();

  const template = await getTemplate(
    "event",
    "{{eventTitle}} - Greetings from {{companyName}}",
    `<h2>{{eventTitle}}</h2>
     <p>{{eventDescription}}</p>
     <p>Best wishes from {{companyName}}</p>`
  );

  const todayEvents = await prisma.event.findMany({
    where: {
      eventDate: {
        gte: getStartOfDay(today),
        lte: getEndOfDay(today),
      },
    },
  });

  console.log("Today events:", todayEvents.length);

  if (!todayEvents.length) return;

  const employees = await prisma.employee.findMany();

  for (const event of todayEvents) {
    for (const emp of employees) {
      const eventType = `event:${event.id}`;

      const duplicate = await alreadySentToday({
        employeeId: emp.id,
        type: eventType,
        to: emp.email,
      });

      if (duplicate) continue;

      const subject = fillTemplate(template.subject, {
        employeeName: emp.name,
        companyName: settings.companyName,
        eventTitle: event.title,
        eventDate: formatDateOnly(event.eventDate),
      });

      const message = fillTemplate(template.content, {
        employeeName: emp.name,
        employeeId: emp.employeeId,
        department: emp.department,
        designation: emp.designation,
        email: emp.email,
        companyName: settings.companyName,
        eventTitle: event.title,
        eventDescription: event.description || "",
        eventDate: formatDateOnly(event.eventDate),
        today: formatDateOnly(today),
      });

      const log = await logScheduledEmail({
        employeeId: emp.id,
        type: eventType,
        to: emp.email,
        subject,
        message,
        scheduledAt: new Date(),
      });

      const result = await sendEmail({
        to: emp.email,
        subject,
        html: message,
      });

      if (result.success) {
        await markLogAsSent(log.id);
        console.log(`🎉 Event mail sent to ${emp.email} for ${event.title}`);
      } else {
        await markLogAsFailed(log.id, result.error);
        console.log(`❌ Event mail failed for ${emp.email}: ${result.error}`);
      }
    }
  }
}

async function processWelcomeEmails() {
  const settings = await getSettings();
  if (!settings.welcomeEnabled) return;

  const now = new Date();
  const day = now.getDay();

  if (day !== 1) return;

  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;

  console.log("Welcome cron time now:", hhmm, "saved:", settings.dailyCronTime);

  if (hhmm !== settings.dailyCronTime) return;

  const template = await getTemplate(
    "welcome",
    "Welcome to the week, {{employeeName}}",
    `<h2>Hello {{employeeName}}</h2>
     <p>Welcome to a new week at {{companyName}}.</p>
     <p>Wishing you a productive and successful week ahead.</p>`
  );

  const employees = await prisma.employee.findMany();

  for (const emp of employees) {
    const duplicate = await alreadySentToday({
      employeeId: emp.id,
      type: "welcome",
      to: emp.email,
    });

    if (duplicate) continue;

    const subject = fillTemplate(template.subject, {
      employeeName: emp.name,
      companyName: settings.companyName,
    });

    const message = fillTemplate(template.content, {
      employeeName: emp.name,
      companyName: settings.companyName,
      department: emp.department,
      designation: emp.designation,
      email: emp.email,
      today: formatDateOnly(now),
    });

    const log = await logScheduledEmail({
      employeeId: emp.id,
      type: "welcome",
      to: emp.email,
      subject,
      message,
      scheduledAt: new Date(),
    });

    const result = await sendEmail({
      to: emp.email,
      subject,
      html: message,
    });

    if (result.success) {
      await markLogAsSent(log.id);
      console.log(`👋 Welcome mail sent to ${emp.email}`);
    } else {
      await markLogAsFailed(log.id, result.error);
      console.log(`❌ Welcome mail failed for ${emp.email}: ${result.error}`);
    }
  }
}

async function processScheduledQueueEmails() {
  const now = new Date();

  const dueEmails = await prisma.emailLog.findMany({
    where: {
      status: "scheduled",
      scheduledAt: {
        lte: now,
      },
      type: {
        startsWith: "manual",
      },
    },
    orderBy: {
      scheduledAt: "asc",
    },
  });

  console.log("Due scheduled emails:", dueEmails.length);

  for (const item of dueEmails) {
    const result = await sendEmail({
      to: item.to,
      subject: item.subject,
      html: item.message,
    });

    if (result.success) {
      await markLogAsSent(item.id);
      console.log(`📨 Scheduled mail sent to ${item.to}`);
    } else {
      await markLogAsFailed(item.id, result.error);
      console.log(`❌ Scheduled mail failed for ${item.to}: ${result.error}`);
    }
  }
}

export async function runEmailSchedulerNow() {
  try {
    console.log("⏰ Running email scheduler:", new Date().toLocaleString());

    await processBirthdays();
    await processAnniversaries();
    await processEvents();
    await processWelcomeEmails();
    await processScheduledQueueEmails();
  } catch (error) {
    console.error("SCHEDULER ERROR:", error.message);
  }
}

export function startEmailScheduler() {
  cron.schedule("* * * * *", async () => {
    await runEmailSchedulerNow();
  });

  console.log("✅ Email scheduler started. Running every minute.");
}