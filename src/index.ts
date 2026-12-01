import app from "./app";
import { initDb } from "./db";

const port = Number(process.env.PORT) || 3000;

async function start() {
  await initDb();
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
