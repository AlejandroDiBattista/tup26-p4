import fs from "node:fs";
import path from "node:path";
import initSqlJs, { type Database as SqlJsDatabase } from "sql.js";
import { drizzle } from "drizzle-orm/sql-js";
import { count } from "drizzle-orm";
import * as schema from "./schema";

const dataDir = path.resolve(process.cwd(), "data");
const dbPath = path.join(dataDir, "minicrm.sqlite");

let rawDb: SqlJsDatabase;

export let db: ReturnType<typeof drizzle<typeof schema>>;

export function persistDatabase(): void {
  if (!rawDb) return;
  fs.mkdirSync(dataDir, { recursive: true });
  const binary = rawDb.export();
  fs.writeFileSync(dbPath, Buffer.from(binary));
}

export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs();
  fs.mkdirSync(dataDir, { recursive: true });

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    rawDb = new SQL.Database(fileBuffer);
  } else {
    rawDb = new SQL.Database();
  }

  db = drizzle(rawDb, { schema });

  rawDb.run(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT NOT NULL,
      telefono TEXT NOT NULL,
      direccion TEXT NOT NULL,
      localidad TEXT NOT NULL,
      creado_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS actividades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
      descripcion TEXT NOT NULL,
      fecha_vencimiento TEXT,
      completada INTEGER NOT NULL DEFAULT 0,
      completada_en TEXT,
      creada_en TEXT NOT NULL
    );
  `);

  const [{ value: total }] = db.select({ value: count() }).from(schema.clientesTable).all();
  if (total > 0) {
    persistDatabase();
    return;
  }

  const now = new Date().toISOString();

  const [ana] = db
    .insert(schema.clientesTable)
    .values({
      nombre: "Ana García",
      email: "ana.garcia@example.com",
      telefono: "381 555 0123",
      direccion: "San Martín 450",
      localidad: "Yerba Buena",
      creadoEn: now,
    })
    .returning()
    .all();

  const [bruno] = db
    .insert(schema.clientesTable)
    .values({
      nombre: "Bruno López",
      email: "bruno.lopez@example.com",
      telefono: "381 555 0144",
      direccion: "24 de Septiembre 820",
      localidad: "San Miguel de Tucumán",
      creadoEn: now,
    })
    .returning()
    .all();

  const [carla] = db
    .insert(schema.clientesTable)
    .values({
      nombre: "Carla Pérez",
      email: "carla.perez@example.com",
      telefono: "381 555 0189",
      direccion: "Av. Aconquija 1200",
      localidad: "Yerba Buena",
      creadoEn: now,
    })
    .returning()
    .all();

  db.insert(schema.actividadesTable)
    .values([
      {
        clienteId: ana.id,
        descripcion: "Consultar nuevas necesidades",
        fechaVencimiento: null,
        completada: false,
        completadaEn: null,
        creadaEn: now,
      },
      {
        clienteId: ana.id,
        descripcion: "Enviar presupuesto",
        fechaVencimiento: "2026-10-16",
        completada: false,
        completadaEn: null,
        creadaEn: now,
      },
      {
        clienteId: ana.id,
        descripcion: "Llamar para seguimiento",
        fechaVencimiento: "2026-12-20",
        completada: false,
        completadaEn: null,
        creadaEn: now,
      },
      {
        clienteId: ana.id,
        descripcion: "Enviar presentación",
        fechaVencimiento: null,
        completada: true,
        completadaEn: "2026-10-15",
        creadaEn: now,
      },
      {
        clienteId: ana.id,
        descripcion: "Primera reunión",
        fechaVencimiento: null,
        completada: true,
        completadaEn: "2026-10-12",
        creadaEn: now,
      },
      {
        clienteId: bruno.id,
        descripcion: "Revisar alcance técnico",
        fechaVencimiento: "2026-12-10",
        completada: false,
        completadaEn: null,
        creadaEn: now,
      },
      {
        clienteId: carla.id,
        descripcion: "Coordinar demo de producto",
        fechaVencimiento: null,
        completada: false,
        completadaEn: null,
        creadaEn: now,
      },
    ])
    .run();

  persistDatabase();
}