import { Router } from "express";
import { ClientesController } from "../controllers/clientes.controller";

const router = Router();

router.get("/clientes", ClientesController.listar);
router.get("/clientes/:id", ClientesController.obtener);
router.post("/clientes", ClientesController.crear);
router.put("/clientes/:id", ClientesController.actualizar);
router.delete("/clientes/:id", ClientesController.eliminar);

router.post("/clientes/:id/actividades", ClientesController.crearActividad);
router.put("/actividades/:id", ClientesController.actualizarActividad);
router.patch("/actividades/:id/completar", ClientesController.completarActividad);
router.delete("/actividades/:id", ClientesController.eliminarActividad);

export default router;
import path from "node:path";
import express from "express";
import { initDatabase } from "./db";
import apiRouter from "./routes/clientes.routes";
import { ClientesController } from "./controllers/clientes.controller";

initDatabase();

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