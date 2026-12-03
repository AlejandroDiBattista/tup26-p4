import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { z } from "zod";

import type { WorkStatus } from "../db/schema.js";
import { UserInputError } from "../errors.js";
import { normalizar_identificador_enunciado } from "./publicar-enunciado-trabajo.js";
import { assessmentGrid, getAssessment, listStudents, setAssessmentResult } from "./store.js";

const execFileAsync = promisify(execFile);
const resultSchema = z.object({
  legajo: z.string(),
  estado: z.enum(["pendiente", "error", "falla", "presentado"]),
});

export type TrabajoComprobable = "tp1" | "tp2" | "tp3" | "tp4";

interface ResultadoAlumnoComprobado {
  legajo: string;
  previousStatus?: WorkStatus;
  status?: WorkStatus;
  error?: string;
  detalle?: string;
  lineas?: number;
}

export interface InformeComprobacion {
  updated: number;
  unchanged: number;
  failed: number;
  results: ResultadoAlumnoComprobado[];
}

export async function ejecutarPruebaTp1(legajo: string) {
  const { stdout } = await execFileAsync(
    process.execPath,
    [path.resolve("tools/probar-tp1.js"), "--json", legajo],
    { timeout: 20_000, killSignal: "SIGKILL", maxBuffer: 1024 * 1024, env: {} },
  );
  const [result] = z.array(resultSchema).length(1).parse(JSON.parse(stdout));
  if (result.legajo !== legajo) throw new Error("La prueba devolvió otro legajo.");
  return result;
}

export async function comprobarTp1(
  ownerEmail: string,
  assessmentId: string,
  legajos: string[],
  ejecutar = ejecutarPruebaTp1,
) {
  return comprobarTrabajo(ownerEmail, assessmentId, legajos, "tp1", ejecutar);
}

export async function comprobarTrabajo(
  ownerEmail: string,
  assessmentId: string,
  legajos: string[],
  trabajo: TrabajoComprobable,
  ejecutar: (legajo: string) => Promise<z.infer<typeof resultSchema> & { detalle?: string; lineas?: number }>,
): Promise<InformeComprobacion> {
  const assessment = await getAssessment(ownerEmail, assessmentId);
  if (normalizar_identificador_enunciado(assessment.title) !== trabajo) {
    throw new Error(`Esta comprobación solo está disponible para ${trabajo.toUpperCase()}.`);
  }
  const roster = await listStudents(ownerEmail);
  const allowed = new Set(roster.map((student) => student.legajo));
  const selected = [...new Set(legajos)];
  if (!selected.length || selected.some((legajo) => !/^\d+$/.test(legajo) || !allowed.has(legajo))) {
    throw new Error(`Seleccioná alumnos de tu padrón para comprobar ${trabajo.toUpperCase()}.`);
  }

  const results: ResultadoAlumnoComprobado[] = selected.map((legajo) => ({ legajo }));
  let next = 0;
  // Keep the server responsive and bound the number of student processes.
  await Promise.all(Array.from({ length: Math.min(4, selected.length) }, async () => {
    while (next < selected.length) {
      const fila = results[next++];
      const { legajo } = fila;
      try {
        const result = await ejecutar(legajo);
        if (result.legajo !== legajo) throw new Error("La prueba devolvió otro legajo.");
        fila.status = result.estado;
        if (result.detalle) fila.detalle = result.detalle;
        if (result.lineas !== undefined) fila.lineas = result.lineas;
      } catch {
        fila.error = "No se pudo ejecutar la comprobación. El estado no se modificó.";
      }
    }
  }));

  const readStatuses = async () => {
    const grid = await assessmentGrid(ownerEmail);
    return new Map(grid.rows.map((row) => [
      row.legajo,
      row.cells.find((cell) => cell.assessmentId === assessmentId)?.status,
    ]));
  };
  const previous = await readStatuses();
  for (const result of results) {
    result.previousStatus = previous.get(result.legajo);
    if (!result.status) continue;
    if (result.previousStatus === undefined) {
      result.error = "No se encontró el estado anterior de la entrega.";
      continue;
    }
    if (result.previousStatus === result.status) continue;
    try {
      await setAssessmentResult(ownerEmail, {
        assessmentId,
        legajo: result.legajo,
        status: result.status,
        expectedStatus: result.previousStatus,
      });
    } catch (error) {
      if (error instanceof UserInputError) result.error = error.message;
      else if (error instanceof Error && /database disk image is malformed|SQLITE_CORRUPT/i.test(error.message)) {
        result.error = "No se pudo guardar el resultado: la base de datos está dañada.";
      } else result.error = "No se pudo guardar el resultado.";
    }
  }
  const saved = await readStatuses().catch(() => undefined);
  for (const result of results) {
    if (result.error) continue;
    if (saved?.get(result.legajo) !== result.status) {
      result.error = "No se pudo verificar el estado guardado.";
    }
  }
  return {
    updated: results.filter((result) => !result.error && result.previousStatus !== result.status).length,
    unchanged: results.filter((result) => !result.error && result.previousStatus === result.status).length,
    failed: results.filter((result) => result.error).length,
    results,
  };
}
