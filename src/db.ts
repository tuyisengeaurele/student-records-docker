import { Pool } from "pg";

// In docker compose DB_HOST is "db", the name of the postgres service.
// Running locally you can point it at localhost instead.
export const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "student_records",
});

const createStudentsTable = `
  CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    program VARCHAR(150) NOT NULL,
    year_of_study INTEGER NOT NULL CHECK (year_of_study BETWEEN 1 AND 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Postgres can take a few seconds to accept connections after the container
// starts, so keep trying for a bit before giving up.
export async function initDb(retries = 10): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query(createStudentsTable);
      console.log("Database ready");
      return;
    } catch (err) {
      console.log(`Database not ready (attempt ${attempt}/${retries}), retrying in 3s`);
      if (attempt === retries) throw err;
      await sleep(3000);
    }
  }
}
