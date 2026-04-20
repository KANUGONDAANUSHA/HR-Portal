import nodemailer from "nodemailer";

function getMailerConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return {
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  };
}

export function createTransporter() {
  const config = getMailerConfig();

  if (!config) {
    console.log("⚠️ SMTP not configured correctly");
    return null;
  }

  return nodemailer.createTransport(config);
}

export async function verifyTransporter() {
  try {
    const transporter = createTransporter();

    if (!transporter) {
      console.log("⚠️ SMTP not configured. Email will not send.");
      return false;
    }

    await transporter.verify();
    console.log("✅ SMTP SERVER IS READY");
    return true;
  } catch (error) {
    console.error("SMTP VERIFY ERROR:", error.message);
    return false;
  }
}

export function getFromAddress() {
  const senderName = process.env.SENDER_NAME || "Nambiar Builders";
  const senderEmail = process.env.EMAIL_USER;

  if (!senderEmail) return "";
  return `"${senderName}" <${senderEmail}>`;
}