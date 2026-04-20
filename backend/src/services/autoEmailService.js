import prisma from "../config/db.js";
import { sendMail } from "../utils/mailer.js";

function isSameMonthDay(dateValue) {
  if (!dateValue) return false;

  const today = new Date();
  const d = new Date(dateValue);

  if (Number.isNaN(d.getTime())) return false;

  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth()
  );
}

function fillTemplate(content, employee) {
  return String(content || "")
    .replace(/{{\s*name\s*}}/gi, employee.name || "")
    .replace(/{{\s*employeeName\s*}}/gi, employee.name || "")
    .replace(/{{\s*department\s*}}/gi, employee.department || "")
    .replace(/{{\s*designation\s*}}/gi, employee.designation || "");
}

async function getTemplateByType(type, defaultSubject, defaultContent) {
  try {
    const template = await prisma.template.findFirst({
      where: { type },
      orderBy: { id: "desc" },
    });

    if (!template) {
      return {
        subject: defaultSubject,
        content: defaultContent,
      };
    }

    return {
      subject: template.subject || defaultSubject,
      content: template.content || defaultContent,
    };
  } catch (error) {
    console.error("GET TEMPLATE ERROR:", error.message);
    return {
      subject: defaultSubject,
      content: defaultContent,
    };
  }
}

async function addQueueLog({ to, subject, status, type }) {
  try {
    await prisma.emailQueue.create({
      data: {
        to,
        subject,
        status,
        type,
      },
    });
  } catch (error) {
    console.error("EMAIL QUEUE LOG ERROR:", error.message);
  }
}

export async function runAutoEmailJob() {
  try {
    console.log("🚀 Running auto email job...");

    const settings = await prisma.appSetting.findFirst({
      orderBy: { id: "desc" },
    });

    const birthdayEnabled = settings?.birthdayEnabled ?? true;
    const anniversaryEnabled = settings?.anniversaryEnabled ?? true;

    const employees = await prisma.employee.findMany({
      orderBy: { id: "desc" },
    });

    if (!employees.length) {
      return {
        success: true,
        message: "No employees found",
        summary: {
          checkedEmployees: 0,
          birthdaySent: 0,
          anniversarySent: 0,
          failed: 0,
        },
      };
    }

    const birthdayTemplate = await getTemplateByType(
      "BIRTHDAY",
      "Happy Birthday 🎉",
      `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Happy Birthday {{name}} 🎂</h2>
          <p>Wishing you joy, success and happiness.</p>
          <p><strong>Nambiar Builders Pvt Ltd</strong></p>
        </div>
      `
    );

    const anniversaryTemplate = await getTemplateByType(
      "ANNIVERSARY",
      "Happy Work Anniversary 🎉",
      `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Happy Work Anniversary {{name}} 🎉</h2>
          <p>Thank you for being a valuable part of our organization.</p>
          <p><strong>Nambiar Builders Pvt Ltd</strong></p>
        </div>
      `
    );

    let birthdaySent = 0;
    let anniversarySent = 0;
    let failed = 0;

    for (const employee of employees) {
      if (!employee.email) continue;

      if (
        birthdayEnabled &&
        employee.dateOfBirth &&
        isSameMonthDay(employee.dateOfBirth)
      ) {
        const html = fillTemplate(birthdayTemplate.content, employee);

        const info = await sendMail({
          to: employee.email,
          subject: birthdayTemplate.subject,
          html,
        });

        if (info) {
          birthdaySent += 1;
          await addQueueLog({
            to: employee.email,
            subject: birthdayTemplate.subject,
            status: "SENT",
            type: "BIRTHDAY",
          });
        } else {
          failed += 1;
          await addQueueLog({
            to: employee.email,
            subject: birthdayTemplate.subject,
            status: "FAILED",
            type: "BIRTHDAY",
          });
        }
      }

      if (
        anniversaryEnabled &&
        employee.joiningDate &&
        isSameMonthDay(employee.joiningDate)
      ) {
        const html = fillTemplate(anniversaryTemplate.content, employee);

        const info = await sendMail({
          to: employee.email,
          subject: anniversaryTemplate.subject,
          html,
        });

        if (info) {
          anniversarySent += 1;
          await addQueueLog({
            to: employee.email,
            subject: anniversaryTemplate.subject,
            status: "SENT",
            type: "ANNIVERSARY",
          });
        } else {
          failed += 1;
          await addQueueLog({
            to: employee.email,
            subject: anniversaryTemplate.subject,
            status: "FAILED",
            type: "ANNIVERSARY",
          });
        }
      }
    }

    return {
      success: true,
      message: "Auto email job completed",
      summary: {
        checkedEmployees: employees.length,
        birthdaySent,
        anniversarySent,
        failed,
      },
    };
  } catch (error) {
    console.error("AUTO EMAIL JOB ERROR:", error);
    return {
      success: false,
      error: error.message || "Auto email job failed",
    };
  }
}