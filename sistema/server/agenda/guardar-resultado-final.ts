import { randomUUID } from "node:crypto";

import { sql } from "@agent-native/core/db/schema";

import { getDb } from "../db/index.js";
import { assessmentResults, type CondicionFinal, type WorkStatus } from "../db/schema.js";
import { UserInputError } from "../errors.js";
import type { TrabajoComprobable } from "./comprobar-tp1.js";
import { normalizar_identificador_enunciado } from "./publicar-enunciado-trabajo.js";
import { identificarEvaluaciones, resultadoFinalAlumno } from "./resultado-final.js";
import { assessmentGrid, attendanceGrid } from "./store.js";

export interface TrabajoVerificado {
  assessmentId: string;
  trabajo: TrabajoComprobable;
  estados: ReadonlyMap<string, WorkStatus | undefined>;
}

export async function guardarResultadoFinal(ownerEmail: string, verificados: TrabajoVerificado[]) {
  return getDb().transaction(async (tx) => {
    const [trabajos, asistencia] = await Promise.all([
      assessmentGrid(ownerEmail, undefined, undefined, tx),
      attendanceGrid(ownerEmail, undefined, tx),
    ]);
    for (const { assessmentId, trabajo, estados } of verificados) {
      const trabajosConEseNombre = trabajos.assessments.filter(({ title }) => normalizar_identificador_enunciado(title) === trabajo);
      if (trabajosConEseNombre.length !== 1 || trabajosConEseNombre[0].id !== assessmentId ||
        estados.size !== trabajos.rows.length || trabajos.rows.some((alumno) => {
          const celda = alumno.cells.find((item) => item.assessmentId === assessmentId);
          return !celda || estados.get(alumno.legajo) !== celda.status;
        })) {
        throw new UserInputError("El padrón o los trabajos cambiaron después de la comprobación. Volvé a calcular el resultado final.");
      }
    }
    const evaluaciones = identificarEvaluaciones(trabajos.assessments);
    if (!evaluaciones.primerParcial || !evaluaciones.segundoParcial) {
      throw new UserInputError("Para calcular el resultado final tienen que estar cargados el primer y el segundo parcial.");
    }

    const assessmentId = evaluaciones.segundoParcial.id;
    const asistenciaPorAlumno = new Map(asistencia.rows.map((fila) => [fila.id, fila]));
    const condiciones: Record<CondicionFinal, number> = { libre: 0, regular: 0, promocionado: 0 };
    const cambios = [];
    const fecha = new Date().toISOString();
    for (const alumno of trabajos.rows) {
      const resultado = resultadoFinalAlumno(evaluaciones, alumno.cells, asistenciaPorAlumno.get(alumno.id));
      condiciones[resultado.condicionFinal] += 1;
      const actual = alumno.cells.find((celda) => celda.assessmentId === assessmentId);
      if (actual?.score === resultado.parcial2 && actual.condicionFinal === resultado.condicionFinal) continue;
      cambios.push({
        id: randomUUID(),
        ownerEmail,
        assessmentId,
        studentId: alumno.id,
        score: resultado.parcial2,
        status: resultado.estadoParcial2,
        submitted: resultado.estadoParcial2 !== "pendiente",
        condicionFinal: resultado.condicionFinal,
        createdAt: fecha,
        updatedAt: fecha,
      });
    }

    // Guardar lotes dentro de la misma transacción para respetar los límites de parámetros de SQL.
    for (let inicio = 0; inicio < cambios.length; inicio += 50) {
      const lote = cambios.slice(inicio, inicio + 50);
      const guardados = await tx.insert(assessmentResults).values(lote).onConflictDoUpdate({
        target: [assessmentResults.ownerEmail, assessmentResults.assessmentId, assessmentResults.studentId],
        set: {
          score: sql`excluded.score`,
          condicionFinal: sql`excluded.condicion_final`,
          updatedAt: fecha,
        },
      }).returning();
      const porAlumno = new Map(guardados.map((fila) => [fila.studentId, fila]));
      for (const cambio of lote) {
        const fila = porAlumno.get(cambio.studentId);
        if (fila?.score !== cambio.score || fila.condicionFinal !== cambio.condicionFinal || fila.status !== cambio.status) {
          throw new Error("No se pudo verificar el resultado final. Volvé a ejecutar el cálculo.");
        }
      }
    }

    return { assessmentId, total: trabajos.rows.length, actualizados: cambios.length, ...condiciones };
  });
}
