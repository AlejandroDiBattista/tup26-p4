import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema.js";

export const client = createClient({
  url: process.env.DATABASE_URL || "file:minicrm.db",
});

export const db = drizzle(client, { schema });

export async function initDb() {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      domicilio TEXT,
      localidad TEXT,
      telefono TEXT
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS actividades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
      descripcion TEXT NOT NULL,
      fecha_compromiso TEXT,
      fecha_finalizacion TEXT
    )
  `);
  await client.executeMultiple(`
    INSERT OR IGNORE INTO clientes (id,nombre,apellido,email,domicilio,localidad,telefono) VALUES
      (123,'Ana','Garcia','ana.garcia@example.com','San Martín 450','Yerba Buena','381 555 0123'),
      (124,'Bruno','Lopez','bruno.lopez@example.com','Av. Aconquija 1200','Yerba Buena','381 555 0456'),
      (125,'Carla','Perez','carla.perez@example.com','25 de Mayo 320','San Miguel de Tucumán','381 555 0789'),
      (126,'Diego','Ruiz','diego.ruiz@example.com','Crisóstomo Álvarez 650','San Miguel de Tucumán','381 555 0112'),
      (127,'Elena','Torres','elena.torres@example.com','Av. Mate de Luna 2800','San Miguel de Tucumán','381 555 0334');
    INSERT OR IGNORE INTO actividades (cliente_id,descripcion,fecha_compromiso,fecha_finalizacion) VALUES
      (123,'Consultar nuevas necesidades',NULL,NULL),
      (123,'Enviar presupuesto','2026-10-16',NULL),
      (123,'Llamar para seguimiento','2026-10-22',NULL),
      (123,'Enviar presentación','2026-10-15','2026-10-15'),
      (123,'Primera reunión','2026-10-12','2026-10-12');
  `);
}
