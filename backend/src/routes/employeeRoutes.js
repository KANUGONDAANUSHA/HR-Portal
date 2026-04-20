import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function parseDate(value) {
  if (!value) return null;

  // Excel numeric date support
  if (typeof value === "number") {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + value * 86400000);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// GET all employees
router.get("/", async (req, res) => {
  try {
    const employees = await prisma.employee.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    console.error("GET EMPLOYEES ERROR:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch employees",
    });
  }
});

// GET employee by id
router.get("/:id", async (req, res) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: Number(req.params.id) },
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
    console.error("GET EMPLOYEE ERROR:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch employee",
    });
  }
});

// ADD single employee
router.post("/", async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      department,
      designation,
      dateOfBirth,
      joiningDate,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: "Name and email are required",
      });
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

    if (employeeId) {
      const existingEmployeeId = await prisma.employee.findFirst({
        where: { employeeId },
      });

      if (existingEmployeeId) {
        return res.status(400).json({
          success: false,
          error: "Employee ID already exists",
        });
      }
    }

    const employee = await prisma.employee.create({
      data: {
        employeeId: employeeId || null,
        name,
        email,
        department: department || null,
        designation: designation || null,
        dateOfBirth: parseDate(dateOfBirth),
        joiningDate: parseDate(joiningDate),
      },
    });

    res.status(201).json({
      success: true,
      message: "Employee added successfully",
      data: employee,
    });
  } catch (error) {
    console.error("ADD EMPLOYEE ERROR:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add employee",
    });
  }
});

// IMPORT employees
router.post("/import", async (req, res) => {
  try {
    const rows = req.body?.employees;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Employees array is required",
      });
    }

    let added = 0;
    let skipped = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      const employeeId = row.employeeId?.toString().trim() || null;
      const name = row.name?.toString().trim();
      const email = row.email?.toString().trim().toLowerCase();
      const department = row.department?.toString().trim() || null;
      const designation = row.designation?.toString().trim() || null;
      const dateOfBirth = parseDate(row.dateOfBirth);
      const joiningDate = parseDate(row.joiningDate);

      if (!name || !email) {
        skipped++;
        errors.push(`Row ${i + 1}: name and email are required`);
        continue;
      }

      const existingEmail = await prisma.employee.findUnique({
        where: { email },
      });

      if (existingEmail) {
        skipped++;
        errors.push(`Row ${i + 1}: email already exists (${email})`);
        continue;
      }

      if (employeeId) {
        const existingEmployeeId = await prisma.employee.findFirst({
          where: { employeeId },
        });

        if (existingEmployeeId) {
          skipped++;
          errors.push(`Row ${i + 1}: employeeId already exists (${employeeId})`);
          continue;
        }
      }

      await prisma.employee.create({
        data: {
          employeeId,
          name,
          email,
          department,
          designation,
          dateOfBirth,
          joiningDate,
        },
      });

      added++;
    }

    return res.json({
      success: true,
      message: "Employee import completed",
      added,
      skipped,
      errors,
    });
  } catch (error) {
    console.error("IMPORT EMPLOYEES ERROR:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to import employees",
    });
  }
});

// UPDATE employee
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      employeeId,
      name,
      email,
      department,
      designation,
      dateOfBirth,
      joiningDate,
    } = req.body;

    const existing = await prisma.employee.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Employee not found",
      });
    }

    if (email && email !== existing.email) {
      const emailExists = await prisma.employee.findUnique({
        where: { email },
      });

      if (emailExists) {
        return res.status(400).json({
          success: false,
          error: "Email already exists",
        });
      }
    }

    if (employeeId && employeeId !== existing.employeeId) {
      const empIdExists = await prisma.employee.findFirst({
        where: { employeeId },
      });

      if (empIdExists) {
        return res.status(400).json({
          success: false,
          error: "Employee ID already exists",
        });
      }
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        employeeId: employeeId || null,
        name: name || existing.name,
        email: email || existing.email,
        department: department || null,
        designation: designation || null,
        dateOfBirth: parseDate(dateOfBirth),
        joiningDate: parseDate(joiningDate),
      },
    });

    res.json({
      success: true,
      message: "Employee updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("UPDATE EMPLOYEE ERROR:", error);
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
    console.error("DELETE EMPLOYEE ERROR:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete employee",
    });
  }
});

export default router;