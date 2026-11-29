import { Router } from "express";
import type { Router as ExpressRouter } from "express";
import { ClientesController } from "../controllers/clientes.controller.js";

const router: ExpressRouter = Router();

router.get("/clientes", ClientesController.listar);
router.get("/clientes/:id", ClientesController.obtener);
router.post("/clientes", ClientesController.crear);
router.put("/clientes/:id", ClientesController.actualizar);
router.delete("/clientes/:id", ClientesController.eliminar);

router.post("/clientes/:id/actividades", ClientesController.crearActividad);
router.put("/actividades/:actividadId", ClientesController.editarActividad);
router.post("/actividades/:actividadId/completar", ClientesController.completarActividad);

export default router;