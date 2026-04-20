import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// GET all templates
router.get("/", async (req, res) => {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { id: "desc" },
    });

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    console.error("GET TEMPLATES ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch templates",
    });
  }
});

// GET single template by id
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid template id",
      });
    }

    const template = await prisma.template.findUnique({
      where: { id },
    });

    if (!template) {
      return res.status(404).json({
        success: false,
        error: "Template not found",
      });
    }

    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("GET TEMPLATE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch template",
    });
  }
});

// GET single template by type
router.get("/type/:type", async (req, res) => {
  try {
    const type = normalizeText(req.params.type);

    if (!type) {
      return res.status(400).json({
        success: false,
        error: "Template type is required",
      });
    }

    const template = await prisma.template.findUnique({
      where: { type },
    });

    if (!template) {
      return res.status(404).json({
        success: false,
        error: "Template not found",
      });
    }

    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("GET TEMPLATE BY TYPE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch template by type",
    });
  }
});

// CREATE template
router.post("/", async (req, res) => {
  try {
    const name = normalizeText(req.body.name);
    const type = normalizeText(req.body.type).toLowerCase();
    const subject = normalizeText(req.body.subject);
    const content = normalizeText(req.body.content);

    if (!name || !type || !subject || !content) {
      return res.status(400).json({
        success: false,
        error: "Name, type, subject and content are required",
      });
    }

    const existingType = await prisma.template.findUnique({
      where: { type },
    });

    if (existingType) {
      return res.status(400).json({
        success: false,
        error: "Template type already exists",
      });
    }

    const template = await prisma.template.create({
      data: {
        name,
        type,
        subject,
        content,
      },
    });

    res.status(201).json({
      success: true,
      message: "Template created successfully",
      data: template,
    });
  } catch (error) {
    console.error("CREATE TEMPLATE ERROR:", error.message);

    if (error.code === "P2002") {
      return res.status(400).json({
        success: false,
        error: "Template type already exists",
      });
    }

    res.status(500).json({
      success: false,
      error: "Failed to create template",
    });
  }
});

// UPDATE template
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid template id",
      });
    }

    const existing = await prisma.template.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Template not found",
      });
    }

    const name =
      req.body.name !== undefined ? normalizeText(req.body.name) : existing.name;

    const type =
      req.body.type !== undefined
        ? normalizeText(req.body.type).toLowerCase()
        : existing.type;

    const subject =
      req.body.subject !== undefined
        ? normalizeText(req.body.subject)
        : existing.subject;

    const content =
      req.body.content !== undefined
        ? normalizeText(req.body.content)
        : existing.content;

    if (!name || !type || !subject || !content) {
      return res.status(400).json({
        success: false,
        error: "Name, type, subject and content cannot be empty",
      });
    }

    if (type !== existing.type) {
      const duplicateType = await prisma.template.findUnique({
        where: { type },
      });

      if (duplicateType) {
        return res.status(400).json({
          success: false,
          error: "Template type already exists",
        });
      }
    }

    const updated = await prisma.template.update({
      where: { id },
      data: {
        name,
        type,
        subject,
        content,
      },
    });

    res.json({
      success: true,
      message: "Template updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("UPDATE TEMPLATE ERROR:", error.message);

    if (error.code === "P2002") {
      return res.status(400).json({
        success: false,
        error: "Template type already exists",
      });
    }

    res.status(500).json({
      success: false,
      error: "Failed to update template",
    });
  }
});

// DELETE template
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid template id",
      });
    }

    const existing = await prisma.template.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Template not found",
      });
    }

    await prisma.template.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: "Template deleted successfully",
    });
  } catch (error) {
    console.error("DELETE TEMPLATE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to delete template",
    });
  }
});

export default router;