import { eq, asc } from "drizzle-orm";
import { db } from "../db/index.js";
import { clientes, actividades } from "../db/schema.js";

export interface ClienteInput {
  nombre: string;
  empresa?: string;
  email?: string;
  telefono?: string;
  notas?: string;
}

export interface ActividadInput {
  titulo: string;
  tipo?: string;
  fecha?: string;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class Clientes {
  static async listar(busqueda?: string) {
    const todos = await db.select().from(clientes).orderBy(asc(clientes.id));
    const q = (busqueda ?? "").trim().toLowerCase();
    if (!q) return todos;

    return todos.filter((c) =>
      Object.values(c).some((val) => String(val ?? "").toLowerCase().includes(q))
    );
  }

  static async obtenerPorId(id: number) {
    const [cliente] = await db.select().from(clientes).where(eq(clientes.id, id));
    if (!cliente) {
      throw new HttpError(404, "Cliente no encontrado");
    }

    const listaActividades = await db
      .select()
      .from(actividades)
      .where(eq(actividades.clienteId, id))
      .orderBy(asc(actividades.completada), asc(actividades.id));

    return { ...cliente, actividades: listaActividades };
  }

  static async crear(data: ClienteInput) {
    const nombre = (data.nombre ?? "").trim();
    if (!nombre) {
      throw new HttpError(400, "El nombre del cliente es obligatorio");
    }

    const [creado] = await db
      .insert(clientes)
      .values({
        nombre,
        empresa: (data.empresa ?? "").trim(),
        email: (data.email ?? "").trim(),
        telefono: (data.telefono ?? "").trim(),
        notas: (data.notas ?? "").trim(),
        creadoEn: new Date().toISOString(),
      })
      .returning();

    return creado;
  }

  static async actualizar(id: number, data: Partial<ClienteInput>) {
    await this.obtenerPorId(id);
    const nombre = data.nombre !== undefined ? data.nombre.trim() : undefined;
    if (nombre !== undefined && !nombre) {
      throw new HttpError(400, "El nombre del cliente no puede quedar vacío");
    }

    const [actualizado] = await db
      .update(clientes)
      .set({
        ...(nombre !== undefined ? { nombre } : {}),
        ...(data.empresa !== undefined ? { empresa: data.empresa.trim() } : {}),
        ...(data.email !== undefined ? { email: data.email.trim() } : {}),
        ...(data.telefono !== undefined ? { telefono: data.telefono.trim() } : {}),
        ...(data.notas !== undefined ? { notas: data.notas.trim() } : {}),
      })
      .where(eq(clientes.id, id))
      .returning();

    return actualizado;
  }

  static async eliminar(id: number) {
    await this.obtenerPorId(id);
    await db.delete(clientes).where(eq(clientes.id, id));
    return { eliminado: true, id };
  }

  static async agregarActividad(clienteId: number, data: ActividadInput) {
    await this.obtenerPorId(clienteId);
    const titulo = (data.titulo ?? "").trim();
    if (!titulo) {
      throw new HttpError(400, "El título de la actividad es obligatorio");
    }

    const [creada] = await db
      .insert(actividades)
      .values({
        clienteId,
        titulo,
        tipo: (data.tipo ?? "Seguimiento").trim() || "Seguimiento",
        fecha: (data.fecha ?? "").trim(),
        completada: false,
        completadaEn: null,
      })
      .returning();

    return creada;
  }

  static async actualizarActividad(actividadId: number, data: Partial<ActividadInput>) {
    const [actual] = await db
      .select()
      .from(actividades)
      .where(eq(actividades.id, actividadId));

    if (!actual) {
      throw new HttpError(404, "Actividad no encontrada");
    }
    if (actual.completada) {
      throw new HttpError(409, "Las actividades completadas no se pueden editar");
    }

    const titulo = data.titulo !== undefined ? data.titulo.trim() : undefined;
    if (titulo !== undefined && !titulo) {
      throw new HttpError(400, "El título de la actividad no puede quedar vacío");
    }

    const [editada] = await db
      .update(actividades)
      .set({
        ...(titulo !== undefined ? { titulo } : {}),
        ...(data.tipo !== undefined ? { tipo: data.tipo.trim() || "Seguimiento" } : {}),
        ...(data.fecha !== undefined ? { fecha: data.fecha.trim() } : {}),
      })
      .where(eq(actividades.id, actividadId))
      .returning();

    return editada;
  }

  static async completarActividad(actividadId: number) {
    const [actual] = await db
      .select()
      .from(actividades)
      .where(eq(actividades.id, actividadId));

    if (!actual) {
      throw new HttpError(404, "Actividad no encontrada");
    }
    if (actual.completada) {
      return actual;
    }

    const [completada] = await db
      .update(actividades)
      .set({
        completada: true,
        completadaEn: new Date().toISOString(),
      })
      .where(eq(actividades.id, actividadId))
      .returning();

    return completada;
  }
}