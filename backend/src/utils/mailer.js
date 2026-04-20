import { createTransporter, getFromAddress } from "../config/mailer.js";

export async function sendEmail({
  to,
  subject,
  html,
  text,
  from,
  cc,
  bcc,
}) {
  try {
    const transporter = createTransporter();

    if (!transporter) {
      return {
        success: false,
        error: "SMTP not configured correctly",
      };
    }

    if (!to || !subject || (!html && !text)) {
      return {
        success: false,
        error: "Missing required email fields",
      };
    }

    const info = await transporter.sendMail({
      from: from || getFromAddress() || process.env.EMAIL_USER,
      to,
      subject,
      html: html || undefined,
      text: text || undefined,
      cc: cc || undefined,
      bcc: bcc || undefined,
    });

    console.log("✅ Email sent:", info.messageId);

    return {
      success: true,
      messageId: info.messageId,
      response: info.response,
    };
  } catch (error) {
    console.error("SEND EMAIL ERROR:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}