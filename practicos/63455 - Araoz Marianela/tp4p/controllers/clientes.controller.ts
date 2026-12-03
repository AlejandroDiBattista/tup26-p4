import type { Request, Response, NextFunction } from "express";
import { Clientes, ServiceError } from "../services/clientes.service";

export class ClientesController {
  public static listar(req: Request, res: Response, next: NextFunction): void {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : "";
      const data = Clientes.buscar(q);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  public static obtener(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const data = Clientes.obtenerPorId(id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  public static crear(req: Request, res: Response, next: NextFunction): void {
    try {
      const creado = Clientes.crear(req.body ?? {});
      res.status(201).json(creado);
    } catch (err) {
      next(err);
    }
  }

  public static actualizar(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const actualizado = Clientes.actualizar(id, req.body ?? {});
      res.json(actualizado);
    } catch (err) {
      next(err);
    }
  }

  public static eliminar(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const resultado = Clientes.eliminar(id);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  }

  public static crearActividad(req: Request, res: Response, next: NextFunction): void {
    try {
      const clienteId = Number(req.params.id);
      const creada = Clientes.agregarActividad(clienteId, req.body ?? {});
      res.status(201).json(creada);
    } catch (err) {
      next(err);
    }
  }

  public static actualizarActividad(req: Request, res: Response, next: NextFunction): void {
    try {
      const actividadId = Number(req.params.id);
      const actualizada = Clientes.actualizarActividad(actividadId, req.body ?? {});
      res.json(actualizada);
    } catch (err) {
      next(err);
    }
  }

  public static completarActividad(req: Request, res: Response, next: NextFunction): void {
    try {
      const actividadId = Number(req.params.id);
      const completada = Clientes.completarActividad(actividadId);
      res.json(completada);
    } catch (err) {
      next(err);
    }
  }

  public static eliminarActividad(req: Request, res: Response, next: NextFunction): void {
    try {
      const actividadId = Number(req.params.id);
      const resultado = Clientes.eliminarActividad(actividadId);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  }

  public static manejarError(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
  ): void {
    if (err instanceof ServiceError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error("Error inesperado:", err);
    res.status(500).json({ error: "Error interno del servidor." });
  }
}