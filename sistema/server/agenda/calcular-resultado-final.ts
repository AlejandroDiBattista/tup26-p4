import { UserInputError } from "../errors.js";
import { comprobarTp1, type InformeComprobacion, type TrabajoComprobable } from "./comprobar-tp1.js";
import { comprobarTp2 } from "./comprobar-tp2.js";
import { comprobarTp3 } from "./comprobar-tp3.js";
import { comprobarTp4 } from "./comprobar-tp4.js";
import { guardarResultadoFinal, type TrabajoVerificado } from "./guardar-resultado-final.js";
import { normalizar_identificador_enunciado } from "./publicar-enunciado-trabajo.js";
import { listAssessments, listStudents } from "./store.js";

const comprobaciones = [
  ["tp1", comprobarTp1],
  ["tp2", comprobarTp2],
  ["tp3", comprobarTp3],
  ["tp4", comprobarTp4],
] as const;

export type InformeTrabajo = { trabajo: TrabajoComprobable } & (
  | { informe: InformeComprobacion }
  | { error: string }
);

export async function calcularResultadoFinal(ownerEmail: string) {
  const [evaluaciones, alumnos] = await Promise.all([
    listAssessments(ownerEmail),
    listStudents(ownerEmail),
  ]);
  if (!alumnos.length) throw new UserInputError("No hay alumnos para calcular el resultado final.");

  const legajos = alumnos.map(({ legajo }) => legajo);
  const informes: InformeTrabajo[] = [];
  const verificados: TrabajoVerificado[] = [];
  // Ejecutar un TP a la vez para mantener el límite de procesos de los comprobadores.
  for (const [trabajo, comprobar] of comprobaciones) {
    const coincidencias = evaluaciones.filter(({ title }) => normalizar_identificador_enunciado(title) === trabajo);
    if (coincidencias.length !== 1) {
      informes.push({ trabajo, error: `Tiene que haber un único trabajo llamado ${trabajo.toUpperCase()}.` });
      continue;
    }
    try {
      const assessmentId = coincidencias[0].id;
      const informe = await comprobar(ownerEmail, assessmentId, legajos);
      informes.push({ trabajo, informe });
      if (!informe.failed) {
        verificados.push({
          assessmentId,
          trabajo,
          estados: new Map(informe.results.map(({ legajo, status }) => [legajo, status])),
        });
      }
    } catch (error) {
      informes.push({
        trabajo,
        error: error instanceof UserInputError ? error.message : "No se pudo completar la comprobación o verificar sus resultados.",
      });
    }
  }

  if (informes.some((item) => "error" in item || item.informe.failed > 0)) {
    return { status: "blocked" as const, informes, error: "El resultado final quedó pendiente por errores en las comprobaciones." };
  }
  try {
    return { status: "calculated" as const, informes, ...(await guardarResultadoFinal(ownerEmail, verificados)) };
  } catch (error) {
    return {
      status: "blocked" as const,
      informes,
      error: error instanceof UserInputError ? error.message : "No se pudo guardar o verificar el resultado final.",
    };
  }
}
