import { asc, eq } from "drizzle-orm";
import { db, persistDatabase } from "../db";
import {
  actividadesTable,
  clientesTable,
  type ActividadRow,
  type ClienteRow,
} from "../db/schema";

export interface ClienteConActividades extends ClienteRow {
  actividades: ActividadRow[];
}

export interface ClienteInput {
  nombre: string;
  email: string;
  telefono: string;
  direccion: string;
  localidad: string;
}

export interface ActividadInput {
  descripcion: string;
  fechaVencimiento?: string | null;
}

export class ServiceError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class Clientes {
  private static normalize(value: unknown): string {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  private static cleanClienteInput(
    input: Partial<ClienteInput>,
    partial = false
  ): Partial<ClienteInput> {
    const cleaned: Partial<ClienteInput> = {};
    const fields: (keyof ClienteInput)[] = [
      "nombre",
      "email",
      "telefono",
      "direccion",
      "localidad",
    ];

    for (const field of fields) {
      const raw = input[field];
      if (raw === undefined) {
        if (!partial) {
          throw new ServiceError(400, `El campo "${field}" es obligatorio.`);
        }
        continue;
      }
      const val = String(raw).trim();
      if (!val) {
        throw new ServiceError(400, `El campo "${field}" no puede estar vacío.`);
      }
      cleaned[field] = val;
    }

    return cleaned;
  }

  private static cleanFecha(fecha: unknown): string | null {
    if (fecha === undefined || fecha === null) return null;
    const str = String(fecha).trim();
    if (!str) return null;
    return str;
  }

  public static buscar(query = ""): ClienteConActividades[] {
    const todos = db
      .select()
      .from(clientesTable)
      .orderBy(asc(clientesTable.nombre), asc(clientesTable.id))
      .all();

    const todasActividades = db
      .select()
      .from(actividadesTable)
      .orderBy(asc(actividadesTable.id))
      .all();

    const actividadesPorCliente = new Map<number, ActividadRow[]>();
    for (const act of todasActividades) {
      const lista = actividadesPorCliente.get(act.clienteId) ?? [];
      lista.push(act);
      actividadesPorCliente.set(act.clienteId, lista);
    }

    const q = Clientes.normalize(query);

    const enriquecidos: ClienteConActividades[] = todos.map((c) => ({
      ...c,
      actividades: actividadesPorCliente.get(c.id) ?? [],
    }));

    if (!q) return enriquecidos;

    return enriquecidos.filter((c) => {
      const textoActividades = c.actividades
        .map((a) => `${a.descripcion}${a.fechaVencimiento ?? ""}`)
        .join(" ");

      const campos = [
        c.id,
        c.nombre,
        c.email,
        c.telefono,
        c.direccion,
        c.localidad,
        textoActividades,
      ]
        .map(Clientes.normalize)
        .join(" ");

      return campos.includes(q);
    });
  }

  public static obtenerPorId(id: number): ClienteConActividades {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ServiceError(400, "ID de cliente inválido.");
    }

    const [cliente] = db
      .select()
      .from(clientesTable)
      .where(eq(clientesTable.id, id))
      .all();

    if (!cliente) {
      throw new ServiceError(404, "Cliente no encontrado.");
    }

    const actividades = db
      .select()
      .from(actividadesTable)
      .where(eq(actividadesTable.clienteId, id))
      .orderBy(asc(actividadesTable.id))
      .all();

    return { ...cliente, actividades };
  }

  public static crear(input: ClienteInput): ClienteConActividades {
    const cleaned = Clientes.cleanClienteInput(input, false) as ClienteInput;
    const [creado] = db
      .insert(clientesTable)
      .values({
        ...cleaned,
        creadoEn: new Date().toISOString(),
      })
      .returning()
      .all();

    persistDatabase();
    return { ...creado, actividades: [] };
  }

  public static actualizar(id: number, input: Partial<ClienteInput>): ClienteConActividades {
    Clientes.obtenerPorId(id);
    const cleaned = Clientes.cleanClienteInput(input, true);

    if (Object.keys(cleaned).length === 0) {
      throw new ServiceError(400, "No se enviaron campos para actualizar.");
    }

    db.update(clientesTable).set(cleaned).where(eq(clientesTable.id, id)).run();

    persistDatabase();
    return Clientes.obtenerPorId(id);
  }

  public static eliminar(id: number): { eliminado: true; id: number } {
    Clientes.obtenerPorId(id);
    db.delete(clientesTable).where(eq(clientesTable.id, id)).run();

    persistDatabase();
    return { eliminado: true, id };
  }

  public static agregarActividad(clienteId: number, input: ActividadInput): ActividadRow {
    Clientes.obtenerPorId(clienteId);

    const descripcion = String(input.descripcion ?? "").trim();
    if (!descripcion) {
      throw new ServiceError(400, "La descripción de la actividad es obligatoria.");
    }

    const [creada] = db
      .insert(actividadesTable)
      .values({
        clienteId,
        descripcion,
        fechaVencimiento: Clientes.cleanFecha(input.fechaVencimiento),
        completada: false,
        completadaEn: null,
        creadaEn: new Date().toISOString(),
      })
      .returning()
      .all();

    persistDatabase();
    return creada;
  }

  public static actualizarActividad(actividadId: number, input: ActividadInput): ActividadRow {
    if (!Number.isInteger(actividadId) || actividadId <= 0) {
      throw new ServiceError(400, "ID de actividad inválido.");
    }

    const [existente] = db
      .select()
      .from(actividadesTable)
      .where(eq(actividadesTable.id, actividadId))
      .all();

    if (!existente) {
      throw new ServiceError(404, "Actividad no encontrada.");
    }

    if (existente.completada) {
      throw new ServiceError(400, "Las actividades completadas no se pueden editar.");
    }

    const descripcion = String(input.descripcion ?? "").trim();
    if (!descripcion) {
      throw new ServiceError(400, "La descripción de la actividad es obligatoria.");
    }

    const [actualizada] = db
      .update(actividadesTable)
      .set({
        descripcion,
        fechaVencimiento: Clientes.cleanFecha(input.fechaVencimiento),
      })
      .where(eq(actividadesTable.id, actividadId))
      .returning()
      .all();

    persistDatabase();
    return actualizada;
  }

  public static completarActividad(actividadId: number): ActividadRow {
    if (!Number.isInteger(actividadId) || actividadId <= 0) {
      throw new ServiceError(400, "ID de actividad inválido.");
    }

    const [existente] = db
      .select()
      .from(actividadesTable)
      .where(eq(actividadesTable.id, actividadId))
      .all();

    if (!existente) {
      throw new ServiceError(404, "Actividad no encontrada.");
    }

    if (existente.completada) {
      return existente;
    }

    const hoyIso = new Date().toISOString().slice(0, 10);

    const [completada] = db
      .update(actividadesTable)
      .set({
        completada: true,
        completadaEn: hoyIso,
      })
      .where(eq(actividadesTable.id, actividadId))
      .returning()
      .all();

    persistDatabase();
    return completada;
  }

  public static eliminarActividad(actividadId: number): { eliminada: true; id: number } {
    if (!Number.isInteger(actividadId) || actividadId <= 0) {
      throw new ServiceError(400, "ID de actividad inválido.");
    }

    const [existente] = db
      .select()
      .from(actividadesTable)
      .where(eq(actividadesTable.id, actividadId))
      .all();

    if (!existente) {
      throw new ServiceError(404, "Actividad no encontrada.");
    }

    if (existente.completada) {
      throw new ServiceError(
        400,
        "Las actividades completadas no se pueden eliminar individualmente."
      );
    }

    db.delete(actividadesTable).where(eq(actividadesTable.id, actividadId)).run();

    persistDatabase();
    return { eliminada: true, id: actividadId };
  }
}