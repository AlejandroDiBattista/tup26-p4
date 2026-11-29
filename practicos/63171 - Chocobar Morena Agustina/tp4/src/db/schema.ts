import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const clientes = sqliteTable("clientes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nombre: text("nombre").notNull(),
  empresa: text("empresa").notNull().default(""),
  email: text("email").notNull().default(""),
  telefono: text("telefono").notNull().default(""),
  notas: text("notas").notNull().default(""),
  creadoEn: text("creado_en").notNull(),
});

export const actividades = sqliteTable("actividades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clienteId: integer("cliente_id")
    .notNull()
    .references(() => clientes.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  tipo: text("tipo").notNull().default("Seguimiento"),
  fecha: text("fecha").notNull().default(""),
  completada: integer("completada", { mode: "boolean" }).notNull().default(false),
  completadaEn: text("completada_en"),
});