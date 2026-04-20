import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function isValidDate(value) {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// GET all employees
router.get("/", async (req, res) => {
  try {
    const employees = await prisma.employee.findMany({
      orderBy: { id: "desc" },
    });

    res.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    console.error("GET EMPLOYEES ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch employees",
    });
  }
});

// GET one employee
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid employee id",
      });
    }

    const employee = await prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        error: "Employee not found",
      });
    }

    res.json({
      success: true,
      data: employee,
    });
  } catch (error) {
    console.error("GET EMPLOYEE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to fetch employee",
    });
  }
});

// CREATE employee
router.post("/", async (req, res) => {
  try {
    const employeeId = normalizeText(req.body.employeeId) || null;
    const name = normalizeText(req.body.name);
    const email = normalizeText(req.body.email).toLowerCase();
    const department = normalizeText(req.body.department) || null;
    const designation = normalizeText(req.body.designation) || null;
    const dateOfBirth = req.body.dateOfBirth;
    const joiningDate = req.body.joiningDate;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: "Name and email are required",
      });
    }

    if (dateOfBirth && !isValidDate(dateOfBirth)) {
      return res.status(400).json({
        success: false,
        error: "Invalid dateOfBirth",
      });
    }

    if (joiningDate && !isValidDate(joiningDate)) {
      return res.status(400).json({
        success: false,
        error: "Invalid joiningDate",
      });
    }

    if (employeeId) {
      const existingEmployeeId = await prisma.employee.findUnique({
        where: { employeeId },
      });

      if (existingEmployeeId) {
        return res.status(400).json({
          success: false,
          error: "Employee ID already exists",
        });
      }
    }

    const existingEmail = await prisma.employee.findUnique({
      where: { email },
    });

    if (existingEmail) {
      return res.status(400).json({
        success: false,
        error: "Email already exists",
      });
    }

    const employee = await prisma.employee.create({
      data: {
        employeeId,
        name,
        email,
        department,
        designation,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        joiningDate: joiningDate ? new Date(joiningDate) : null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: employee,
    });
  } catch (error) {
    console.error("CREATE EMPLOYEE ERROR:", error.message);

    if (error.code === "P2002") {
      return res.status(400).json({
        success: false,
        error: "Employee email or employee ID already exists",
      });
    }

    res.status(500).json({
      success: false,
      error: "Failed to create employee",
    });
  }
});

// UPDATE employee
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid employee id",
      });
    }

    const existing = await prisma.employee.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Employee not found",
      });
    }

    const employeeId =
      req.body.employeeId !== undefined
        ? normalizeText(req.body.employeeId) || null
        : existing.employeeId;

    const name =
      req.body.name !== undefined
        ? normalizeText(req.body.name)
        : existing.name;

    const email =
      req.body.email !== undefined
        ? normalizeText(req.body.email).toLowerCase()
        : existing.email;

    const department =
      req.body.department !== undefined
        ? normalizeText(req.body.department) || null
        : existing.department;

    const designation =
      req.body.designation !== undefined
        ? normalizeText(req.body.designation) || null
        : existing.designation;

    const dateOfBirth =
      req.body.dateOfBirth !== undefined
        ? req.body.dateOfBirth
        : existing.dateOfBirth;

    const joiningDate =
      req.body.joiningDate !== undefined
        ? req.body.joiningDate
        : existing.joiningDate;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: "Name and email are required",
      });
    }

    if (dateOfBirth && !isValidDate(dateOfBirth)) {
      return res.status(400).json({
        success: false,
        error: "Invalid dateOfBirth",
      });
    }

    if (joiningDate && !isValidDate(joiningDate)) {
      return res.status(400).json({
        success: false,
        error: "Invalid joiningDate",
      });
    }

    if (employeeId && employeeId !== existing.employeeId) {
      const duplicateEmployeeId = await prisma.employee.findUnique({
        where: { employeeId },
      });

      if (duplicateEmployeeId) {
        return res.status(400).json({
          success: false,
          error: "Employee ID already exists",
        });
      }
    }

    if (email !== existing.email) {
      const duplicateEmail = await prisma.employee.findUnique({
        where: { email },
      });

      if (duplicateEmail) {
        return res.status(400).json({
          success: false,
          error: "Email already exists",
        });
      }
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        employeeId,
        name,
        email,
        department,
        designation,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        joiningDate: joiningDate ? new Date(joiningDate) : null,
      },
    });

    res.json({
      success: true,
      message: "Employee updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("UPDATE EMPLOYEE ERROR:", error.message);

    if (error.code === "P2002") {
      return res.status(400).json({
        success: false,
        error: "Employee email or employee ID already exists",
      });
    }

    res.status(500).json({
      success: false,
      error: "Failed to update employee",
    });
  }
});

// DELETE employee
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid employee id",
      });
    }

    const existing = await prisma.employee.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Employee not found",
      });
    }

    await prisma.employee.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: "Employee deleted successfully",
    });
  } catch (error) {
    console.error("DELETE EMPLOYEE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to delete employee",
    });
  }
});

export default router;