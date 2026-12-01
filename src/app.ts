import path from "path";
import express, { NextFunction, Request, Response } from "express";
import { pool } from "./db";
import studentsRouter from "./routes/students";

const app = express();

app.use(express.json());

// The web page lives in /public, one level up from both src and dist
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "unreachable" });
  }
});

app.use("/api/students", studentsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Express 5 forwards errors from async handlers here automatically
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
