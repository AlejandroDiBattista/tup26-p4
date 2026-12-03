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

const HEADERS = [
  "Legajo", "Nombre y Apellido", "Teléfono", "GitHub", "Asistencia", "P1", "P2", "Practicos",
  "Condición final",
];
const MIN_WIDTHS = [6, 40, 14, 25, 10, 7, 4, 10, 14];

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

function tablaAlumnos(course: CursoParaMarkdown): string {
  const rows = course.students.map((student) => {
    const estadosPracticos = course.assessments.map(
      ({ id }) => student.assessmentStatuses[id] ?? "pendiente",
    );
    return [
      student.legajo,
      `${student.apellido}, ${student.nombre}`,
      student.telefono || "-",
      student.github || "-",
      String(Math.ceil(student.asistencias)),
      student.parcial1?.toFixed(1) ?? "-",
      student.parcial2?.toFixed(1) ?? "-",
      estadosPracticos.map((estado) => STATUS_ICONS[estado]).join("") || "-",
      student.condicionFinal === null ? "-" : CONDICIONES[student.condicionFinal],
    ].map(unaLinea);
  });
  const widths = HEADERS.map((header, index) =>
    Math.max(MIN_WIDTHS[index], header.length, ...rows.map((row) => anchoVisible(row[index]))),
  );
  const formatRow = (row: string[]) => row.map((value, index) => {
    if (index === row.length - 1) return value;
    const padding = " ".repeat(widths[index] - anchoVisible(value));
    return index === 5 || index === 6 ? padding + value : value + padding;
  }).join("  ");

  return [
    formatRow(HEADERS),
    widths.map((width) => "-".repeat(width)).join("  "),
    ...rows.map(formatRow),
  ].join("\n");
}

export function exportar_alumnos_md(
  courses: CursoParaMarkdown[],
  title = TITULO_ALUMNOS_MD,
): string {
  const sections = courses.map(
    (course) => `## ${nombreSeccion(course.name)}\n\`\`\`text\n${tablaAlumnos(course)}\n\`\`\``,
  );

  return [`# ${unaLinea(title)}`, ...sections].join("\n\n") + "\n";
}
