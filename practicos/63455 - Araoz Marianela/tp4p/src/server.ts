import path from "node:path";
import express from "express";
import { initDatabase } from "./db";
import apiRouter from "./routes/clientes.routes";
import { ClientesController } from "./controllers/clientes.controller";

async function start(): Promise<void> {
  await initDatabase();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const publicDir = path.resolve(process.cwd(), "public");

  app.use(express.json());
  app.use(express.static(publicDir));

  app.get("/", (_req, res) => {
    res.sendFile(path.join(publicDir, "MiniCRM.html"));
  });

  app.use("/api", apiRouter);
  app.use(ClientesController.manejarError);

  app.listen(PORT, () => {
    console.log(`MiniCRM corriendo en http://localhost:${PORT}/MiniCRM.html`);
  });
}

start().catch((err) => {
  console.error("Error al iniciar servidor:", err);
  process.exit(1);
});