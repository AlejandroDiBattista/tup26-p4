import type { Request, Response } from "express";
import { Clientes } from "../services/clientes.service.js";

export async function buscarClientes(req: Request, res: Response) {
  res.json(await Clientes.buscar(String(req.query.q || "")));
}
export async function obtenerCliente(req: Request, res: Response) {
  const cliente = await Clientes.obtener(Number(req.params.id));
  if (!cliente) return res.status(404).json({ error: "Cliente no encontrado" });
  res.json(cliente);
}
export async function crearCliente(req: Request, res: Response) {
  if (!req.body.nombre?.trim() || !req.body.apellido?.trim() || !req.body.email?.trim())
    return res.status(400).json({ error: "Nombre, apellido y email son obligatorios" });
  try { res.status(201).json(await Clientes.crear(req.body)); }
  catch (error: any) { res.status(409).json({ error: error.message?.includes("UNIQUE") ? "El email ya existe" : "No se pudo crear el cliente" }); }
}
export async function actualizarCliente(req: Request, res: Response) {
  try {
    const cliente = await Clientes.actualizar(Number(req.params.id), req.body);
    if (!cliente) return res.status(404).json({ error: "Cliente no encontrado" });
    res.json(cliente);
  } catch { res.status(409).json({ error: "El email ya existe" }); }
}
export async function eliminarCliente(req: Request, res: Response) {
  res.json({ eliminado: await Clientes.eliminar(Number(req.params.id)) });
}
export async function listarActividades(req: Request, res: Response) {
  res.json(await Clientes.listarActividades(Number(req.params.id)));
}
export async function crearActividad(req: Request, res: Response) {
  if (!req.body.descripcion?.trim()) return res.status(400).json({ error: "La descripcion es obligatoria" });
  if (!await Clientes.obtener(Number(req.params.id))) return res.status(404).json({ error: "Cliente no encontrado" });
  res.status(201).json(await Clientes.crearActividad(Number(req.params.id), req.body));
}
