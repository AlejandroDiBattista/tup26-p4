import type { Request, Response, NextFunction } from "express";
import { Clientes, HttpError } from "../services/clientes.service.js";

function parseId(raw: string | string[] | undefined, label = "ID"): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, `${label} inválido`);
  }
  return num;
}

export class ClientesController {
  static async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : undefined;
      const data = await Clientes.listar(q);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  static async obtener(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id, "ID de cliente");
      const data = await Clientes.obtenerPorId(id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  static async crear(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await Clientes.crear(req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }

  static async actualizar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id, "ID de cliente");
      const data = await Clientes.actualizar(id, req.body);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  static async eliminar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id, "ID de cliente");
      const data = await Clientes.eliminar(id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  static async crearActividad(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id, "ID de cliente");
      const data = await Clientes.agregarActividad(id, req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }

  static async editarActividad(req: Request, res: Response, next: NextFunction) {
    try {
      const actividadId = parseId(req.params.actividadId, "ID de actividad");
      const data = await Clientes.actualizarActividad(actividadId, req.body);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  static async completarActividad(req: Request, res: Response, next: NextFunction) {
    try {
      const actividadId = parseId(req.params.actividadId, "ID de actividad");
      const data = await Clientes.completarActividad(actividadId);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
}