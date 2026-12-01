import { asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { actividades, clientes } from "../db/schema.js";

export type ClienteInput = {
  nombre: string;
  apellido: string;
  email: string;
  domicilio?: string;
  localidad?: string;
  telefono?: string;
};

export type ActividadInput = {
  descripcion: string;
  fechaCompromiso?: string | null;
};

export class Clientes {
  static async buscar(q = "") {
    if (!q.trim()) {
      return db.select().from(clientes).orderBy(asc(clientes.apellido), asc(clientes.nombre));
    }
    const term = `%${q.trim()}%`;
    return db.select().from(clientes).where(or(
      ilike(clientes.nombre, term),
      ilike(clientes.apellido, term),
      ilike(clientes.email, term),
      ilike(clientes.domicilio, term),
      ilike(clientes.localidad, term),
      ilike(clientes.telefono, term),
      sql`CAST(${clientes.id} AS TEXT) LIKE ${term}`
    )).orderBy(asc(clientes.apellido), asc(clientes.nombre));
  }

  static async obtener(id: number) {
    const rows = await db.select().from(clientes).where(eq(clientes.id, id)).limit(1);
    if (!rows[0]) return null;
    const acts = await db.select().from(actividades).where(eq(actividades.clienteId, id)).orderBy(asc(actividades.id));
    return { ...rows[0], actividades: acts };
  }

  static async crear(data: ClienteInput) {
    const result = await db.insert(clientes).values({
      nombre: data.nombre.trim(),
      apellido: data.apellido.trim(),
      email: data.email.trim().toLowerCase(),
      domicilio: data.domicilio?.trim() || null,
      localidad: data.localidad?.trim() || null,
      telefono: data.telefono?.trim() || null,
    }).returning();
    return result[0];
  }

  static async actualizar(id: number, data: ClienteInput) {
    const result = await db.update(clientes).set({
      nombre: data.nombre.trim(),
      apellido: data.apellido.trim(),
      email: data.email.trim().toLowerCase(),
      domicilio: data.domicilio?.trim() || null,
      localidad: data.localidad?.trim() || null,
      telefono: data.telefono?.trim() || null,
    }).where(eq(clientes.id, id)).returning();
    return result[0] || null;
  }

  static async eliminar(id: number) {
    await db.delete(actividades).where(eq(actividades.clienteId, id));
    const result = await db.delete(clientes).where(eq(clientes.id, id)).returning();
    return !!result[0];
  }

  static async listarActividades(clienteId: number) {
    return db.select().from(actividades).where(eq(actividades.clienteId, clienteId)).orderBy(asc(actividades.id));
  }

  static async crearActividad(clienteId: number, data: ActividadInput) {
    const result = await db.insert(actividades).values({
      clienteId,
      descripcion: data.descripcion.trim(),
      fechaCompromiso: data.fechaCompromiso || null,
      fechaFinalizacion: null,
    }).returning();
    return result[0];
  }

  static async actualizarActividad(id: number, data: ActividadInput) {
    const actual = await db.select().from(actividades).where(eq(actividades.id, id)).limit(1);
    if (!actual[0]) return null;
    if (actual[0].fechaFinalizacion) throw new Error("Las actividades completadas no se pueden editar");
    const result = await db.update(actividades).set({
      descripcion: data.descripcion.trim(),
      fechaCompromiso: data.fechaCompromiso || null,
    }).where(eq(actividades.id, id)).returning();
    return result[0];
  }

  static async completarActividad(id: number) {
    const hoy = new Date().toISOString().slice(0, 10);
    const result = await db.update(actividades).set({ fechaFinalizacion: hoy }).where(eq(actividades.id, id)).returning();
    return result[0] || null;
  }

  static async eliminarActividad(id: number) {
    const actual = await db.select().from(actividades).where(eq(actividades.id, id)).limit(1);
    if (!actual[0]) return false;
    if (actual[0].fechaFinalizacion) throw new Error("Las actividades completadas no se pueden borrar individualmente");
    const result = await db.delete(actividades).where(eq(actividades.id, id)).returning();
    return !!result[0];
  }
}
