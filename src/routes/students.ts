import { Router, Request, Response } from "express";
import { pool } from "../db";
import { validateStudent, cleanStudent } from "../validation";

const router = Router();

// Rename the snake_case columns so the API returns camelCase JSON
const columns = `
  id,
  first_name AS "firstName",
  last_name AS "lastName",
  email,
  program,
  year_of_study AS "yearOfStudy",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

function parseId(req: Request, res: Response): number | null {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "Invalid student id" });
    return null;
  }
  return id;
}

// 23505 is the postgres error code for a unique constraint violation
function isDuplicateEmail(err: any): boolean {
  return err?.code === "23505";
}

router.get("/", async (_req, res) => {
  const result = await pool.query(`SELECT ${columns} FROM students ORDER BY id`);
  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  const result = await pool.query(`SELECT ${columns} FROM students WHERE id = $1`, [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Student not found" });
  }
  res.json(result.rows[0]);
});

router.post("/", async (req, res) => {
  const errors = validateStudent(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const s = cleanStudent(req.body);
  try {
    const result = await pool.query(
      `INSERT INTO students (first_name, last_name, email, program, year_of_study)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${columns}`,
      [s.firstName, s.lastName, s.email, s.program, s.yearOfStudy]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (isDuplicateEmail(err)) {
      return res.status(409).json({ error: "A student with this email already exists" });
    }
    throw err;
  }
});

router.put("/:id", async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  const errors = validateStudent(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const s = cleanStudent(req.body);
  try {
    const result = await pool.query(
      `UPDATE students
       SET first_name = $1, last_name = $2, email = $3, program = $4,
           year_of_study = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING ${columns}`,
      [s.firstName, s.lastName, s.email, s.program, s.yearOfStudy, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Student not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    if (isDuplicateEmail(err)) {
      return res.status(409).json({ error: "A student with this email already exists" });
    }
    throw err;
  }
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  const result = await pool.query("DELETE FROM students WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Student not found" });
  }
  res.status(204).send();
});

export default router;
