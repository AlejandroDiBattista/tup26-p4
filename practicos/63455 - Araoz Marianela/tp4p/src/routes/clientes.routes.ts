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
