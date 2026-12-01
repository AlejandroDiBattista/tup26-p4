import type { Request, Response } from "express";
import { Clientes } from "../services/clientes.service.js";

export async function actualizarActividad(req: Request, res: Response) {
  if (!req.body.descripcion?.trim()) return res.status(400).json({ error: "La descripcion es obligatoria" });
  try {
    const actividad = await Clientes.actualizarActividad(Number(req.params.id), req.body);
    if (!actividad) return res.status(404).json({ error: "Actividad no encontrada" });
    res.json(actividad);
  } catch (error: any) { res.status(409).json({ error: error.message }); }
}
export async function completarActividad(req: Request, res: Response) {
  const actividad = await Clientes.completarActividad(Number(req.params.id));
  if (!actividad) return res.status(404).json({ error: "Actividad no encontrada" });
  res.json(actividad);
}
export async function eliminarActividad(req: Request, res: Response) {
  try { res.json({ eliminado: await Clientes.eliminarActividad(Number(req.params.id)) }); }
  catch (error: any) { res.status(409).json({ error: error.message }); }
}
