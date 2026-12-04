import type { CondicionFinal, WorkStatus } from "../db/schema.js";

export interface AlumnoParaMarkdown {
  legajo: string;
  apellido: string;
  nombre: string;
  telefono: string | null;
  github: string | null;
  asistencias: number;
  parcial1: number | null;
  parcial2: number | null;
  condicionFinal: CondicionFinal | null;
  assessmentStatuses: Record<string, WorkStatus>;
}

export interface TrabajoParaMarkdown {
  id: string;
  title: string;
}

export interface CursoParaMarkdown {
  name: string;
  students: AlumnoParaMarkdown[];
  assessments: TrabajoParaMarkdown[];
}

export const TITULO_ALUMNOS_MD = "TUP 2026 - Programación IV";

export type TipoExportacionMd = "alumnos" | "resultado";

const CONDICIONES: Record<CondicionFinal, string> = {
  libre: "Libre",
  regular: "Regular",
  promocionado: "Promocionado",
};

const STATUS_ICONS: Record<WorkStatus, string> = {
  pendiente: "⚫️",
  error: "🔴",
  falla: "🟡",
  presentado: "🟢",
};

function unaLinea(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function anchoVisible(value: string): number {
  // Cada icono de los prácticos ocupa dos columnas monoespaciadas.
  return value.replace(/\uFE0F/g, "").replace(/[⚫🔴🟡🟢]/gu, "  ").length;
}

function nombreSeccion(courseName: string): string {
  const name = unaLinea(courseName);
  const parts = name.split(/\s+-\s+/);
  const suffix = parts[parts.length - 1];
  return suffix && /^C\d+[\w-]*$/i.test(suffix) ? suffix : name;
}

interface Columna {
  titulo: string;
  ancho: number;
  contacto?: boolean;
  derecha?: boolean;
  valor: (alumno: AlumnoParaMarkdown, curso: CursoParaMarkdown) => string;
}

const COLUMNAS: Columna[] = [
  { titulo: "Legajo", ancho: 6, valor: (a) => a.legajo },
  { titulo: "Nombre y Apellido", ancho: 40, valor: (a) => `${a.apellido}, ${a.nombre}` },
  { titulo: "Teléfono", ancho: 14, contacto: true, valor: (a) => a.telefono || "-" },
  { titulo: "GitHub", ancho: 25, contacto: true, valor: (a) => a.github || "-" },
  { titulo: "Asistencia", ancho: 10, valor: (a) => String(Math.ceil(a.asistencias)) },
  { titulo: "P1", ancho: 7, derecha: true, valor: (a) => a.parcial1?.toFixed(1) ?? "-" },
  { titulo: "P2", ancho: 4, derecha: true, valor: (a) => a.parcial2?.toFixed(1) ?? "-" },
  {
    titulo: "Practicos", ancho: 10,
    valor: (a, curso) => curso.assessments
      .map(({ id }) => STATUS_ICONS[a.assessmentStatuses[id] ?? "pendiente"]).join("") || "-",
  },
  {
    titulo: "Condición final", ancho: 14,
    valor: (a) => a.condicionFinal === null ? "-" : CONDICIONES[a.condicionFinal],
  },
];

function tablaAlumnos(course: CursoParaMarkdown, columnas: Columna[]): string {
  const rows = course.students.map((student) =>
    columnas.map(({ valor }) => unaLinea(valor(student, course))),
  );
  const widths = columnas.map(({ titulo, ancho }, index) =>
    Math.max(ancho, titulo.length, ...rows.map((row) => anchoVisible(row[index]))),
  );
  const formatRow = (row: string[]) => row.map((value, index) => {
    if (index === row.length - 1) return value;
    const padding = " ".repeat(widths[index] - anchoVisible(value));
    return columnas[index].derecha ? padding + value : value + padding;
  }).join("  ");

  return [
    formatRow(columnas.map(({ titulo }) => titulo)),
    widths.map((width) => "-".repeat(width)).join("  "),
    ...rows.map(formatRow),
  ].join("\n");
}

export function exportar_alumnos_md(
  courses: CursoParaMarkdown[],
  title = TITULO_ALUMNOS_MD,
  tipo: TipoExportacionMd = "alumnos",
): string {
  const columnas = tipo === "resultado" ? COLUMNAS.filter((columna) => !columna.contacto) : COLUMNAS;
  const sections = courses.map(
    (course) => `## ${nombreSeccion(course.name)}\n\`\`\`text\n${tablaAlumnos(course, columnas)}\n\`\`\``,
  );

  return [`# ${unaLinea(title)}`, ...sections].join("\n\n") + "\n";
}
