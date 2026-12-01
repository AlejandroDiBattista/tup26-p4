import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { initDb } from "./db/index.js";
import clientesRouter from "./routes/clientes.routes.js";
import actividadesRouter from "./routes/actividades.routes.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "..", "public");

app.use(express.json());
app.use(express.static(publicDir));
app.use("/api/clientes", clientesRouter);
app.use("/api", actividadesRouter);
app.get("/", (_req, res) => res.sendFile(path.join(publicDir, "MiniCRM.html")));

await initDb();
app.listen(port, () => console.log(`MiniCRM disponible en http://localhost:${port}`));
