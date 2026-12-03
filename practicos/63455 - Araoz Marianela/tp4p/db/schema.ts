import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const clientesTable = sqliteTable("clientes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nombre: text("nombre").notNull(),
  email: text("email").notNull(),
  telefono: text("telefono").notNull(),
  direccion: text("direccion").notNull(),
  localidad: text("localidad").notNull(),
  creadoEn: text("creado_en").notNull(),
});

export const actividadesTable = sqliteTable("actividades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clienteId: integer("cliente_id")
    .notNull()
    .references(() => clientesTable.id, { onDelete: "cascade" }),
  descripcion: text("descripcion").notNull(),
  fechaVencimiento: text("fecha_vencimiento"),
  completada: integer("completada", { mode: "boolean" }).notNull().default(false),
  completadaEn: text("completada_en"),
  creadaEn: text("creada_en").notNull(),
});

export type ClienteRow = typeof clientesTable.$inferSelect;
export type NuevoClienteRow = typeof clientesTable.$inferInsert;
export type ActividadRow = typeof actividadesTable.$inferSelect;
export type NuevaActividadRow = typeof actividadesTable.$inferInsert;