import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

const defaultSettings = {
  companyName: "Nambiar Builders",
  supportEmail: "support@nambiarbuilders.com",
  senderName: "Nambiar Builders Pvt Ltd",
  birthdayEnabled: true,
  anniversaryEnabled: true,
  welcomeEnabled: true,
  dailyCronTime: "09:00",
  theme: "brown",
};

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// GET settings
router.get("/", async (req, res) => {
  try {
    let settings = await prisma.appSetting.findFirst({
      orderBy: { id: "desc" },
    });

    if (!settings) {
      settings = await prisma.appSetting.create({
        data: defaultSettings,
      });
    }

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error("LOAD SETTINGS ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to load settings",
    });
  }
});

// POST settings save
router.post("/", async (req, res) => {
  try {
    let settings = await prisma.appSetting.findFirst({
      orderBy: { id: "desc" },
    });

    if (!settings) {
      settings = await prisma.appSetting.create({
        data: defaultSettings,
      });
    }

    const updated = await prisma.appSetting.update({
      where: { id: settings.id },
      data: {
        companyName:
          req.body.companyName !== undefined
            ? normalizeText(req.body.companyName)
            : settings.companyName,
        supportEmail:
          req.body.supportEmail !== undefined
            ? normalizeText(req.body.supportEmail)
            : settings.supportEmail,
        senderName:
          req.body.senderName !== undefined
            ? normalizeText(req.body.senderName)
            : settings.senderName,
        birthdayEnabled:
          req.body.birthdayEnabled !== undefined
            ? Boolean(req.body.birthdayEnabled)
            : settings.birthdayEnabled,
        anniversaryEnabled:
          req.body.anniversaryEnabled !== undefined
            ? Boolean(req.body.anniversaryEnabled)
            : settings.anniversaryEnabled,
        welcomeEnabled:
          req.body.welcomeEnabled !== undefined
            ? Boolean(req.body.welcomeEnabled)
            : settings.welcomeEnabled,
        dailyCronTime:
          req.body.dailyCronTime !== undefined
            ? normalizeText(req.body.dailyCronTime)
            : settings.dailyCronTime,
        theme:
          req.body.theme !== undefined
            ? normalizeText(req.body.theme)
            : settings.theme,
      },
    });

    res.json({
      success: true,
      message: "Settings saved successfully",
      data: updated,
    });
  } catch (error) {
    console.error("SAVE SETTINGS ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to save settings",
    });
  }
});

// PUT settings update
router.put("/", async (req, res) => {
  try {
    let settings = await prisma.appSetting.findFirst({
      orderBy: { id: "desc" },
    });

    if (!settings) {
      settings = await prisma.appSetting.create({
        data: defaultSettings,
      });
    }

    const updated = await prisma.appSetting.update({
      where: { id: settings.id },
      data: {
        companyName:
          req.body.companyName !== undefined
            ? normalizeText(req.body.companyName)
            : settings.companyName,
        supportEmail:
          req.body.supportEmail !== undefined
            ? normalizeText(req.body.supportEmail)
            : settings.supportEmail,
        senderName:
          req.body.senderName !== undefined
            ? normalizeText(req.body.senderName)
            : settings.senderName,
        birthdayEnabled:
          req.body.birthdayEnabled !== undefined
            ? Boolean(req.body.birthdayEnabled)
            : settings.birthdayEnabled,
        anniversaryEnabled:
          req.body.anniversaryEnabled !== undefined
            ? Boolean(req.body.anniversaryEnabled)
            : settings.anniversaryEnabled,
        welcomeEnabled:
          req.body.welcomeEnabled !== undefined
            ? Boolean(req.body.welcomeEnabled)
            : settings.welcomeEnabled,
        dailyCronTime:
          req.body.dailyCronTime !== undefined
            ? normalizeText(req.body.dailyCronTime)
            : settings.dailyCronTime,
        theme:
          req.body.theme !== undefined
            ? normalizeText(req.body.theme)
            : settings.theme,
      },
    });

    res.json({
      success: true,
      message: "Settings updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("UPDATE SETTINGS ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to update settings",
    });
  }
});

export default router;