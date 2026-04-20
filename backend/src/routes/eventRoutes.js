import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function isValidDate(value) {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

router.get("/", async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { eventDate: "asc" },
    });

    res.json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error("GET EVENTS ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch events",
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid event id",
      });
    }

    const event = await prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        error: "Event not found",
      });
    }

    res.json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error("GET EVENT ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch event",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, description, eventDate } = req.body;

    if (!title || !eventDate) {
      return res.status(400).json({
        success: false,
        error: "Title and eventDate are required",
      });
    }

    if (!isValidDate(eventDate)) {
      return res.status(400).json({
        success: false,
        error: "Invalid eventDate",
      });
    }

    const event = await prisma.event.create({
      data: {
        title: title.trim(),
        description: description?.trim() || "",
        eventDate: new Date(eventDate),
      },
    });

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    console.error("CREATE EVENT ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to create event",
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, description, eventDate } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid event id",
      });
    }

    const existing = await prisma.event.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Event not found",
      });
    }

    if (eventDate && !isValidDate(eventDate)) {
      return res.status(400).json({
        success: false,
        error: "Invalid eventDate",
      });
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: title ? title.trim() : existing.title,
        description:
          description !== undefined ? description.trim() : existing.description,
        eventDate: eventDate ? new Date(eventDate) : existing.eventDate,
      },
    });

    res.json({
      success: true,
      message: "Event updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("UPDATE EVENT ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to update event",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid event id",
      });
    }

    const existing = await prisma.event.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Event not found",
      });
    }

    await prisma.event.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    console.error("DELETE EVENT ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to delete event",
    });
  }
});

export default router;