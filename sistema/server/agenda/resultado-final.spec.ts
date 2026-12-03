import { describe, expect, it } from "vitest";

import type { WorkStatus } from "../db/schema";
import { identificarEvaluaciones, resultadoFinalAlumno } from "./resultado-final";

const evaluaciones = identificarEvaluaciones([
  { id: "p2", title: "2do Parcial", graded: true },
  { id: "recuperatorio", title: "Recuperatorio", graded: true },
  { id: "tp1", title: "TP 1", graded: false },
  { id: "p1", title: "1er Parcial", graded: true },
  { id: "tp2", title: "TP 2", graded: false },
  { id: "tp3", title: "TP 3", graded: false },
]);

function celdas(estadoP2: WorkStatus, notaP1: number, estadoTp3: WorkStatus = "pendiente") {
  return [
    { assessmentId: "p1", status: "presentado" as const, score: notaP1 },
    { assessmentId: "p2", status: estadoP2, score: 7 },
    { assessmentId: "tp1", status: "error" as const, score: null },
    { assessmentId: "tp2", status: "falla" as const, score: null },
    { assessmentId: "tp3", status: estadoTp3, score: null },
  ];
}

describe("resultado final", () => {
  it.each([
    ["pendiente", null], ["error", 4], ["falla", 6], ["presentado", 10],
  ] as const)("convierte P2 %s en %s según el estado registrado", (status, score) => {
    expect(resultadoFinalAlumno(evaluaciones, celdas(status, 9.5))).toMatchObject({
      parcial1: 9.5,
      parcial2: score,
    });
  });

  it("promociona con al menos 8 en ambos parciales y todos los prácticos entregados", () => {
    expect(resultadoFinalAlumno(evaluaciones, celdas("presentado", 8, "presentado")).condicionFinal)
      .toBe("promocionado");
  });

  it("distingue 30% exacto de una asistencia apenas superior que redondea igual", () => {
    const resultados = celdas("falla", 8);
    expect(resultadoFinalAlumno(evaluaciones, resultados, {
      asistencias: 30, presentes: 29, tardes: 2, ausentes: 69,
    }).condicionFinal).toBe("libre");
    expect(resultadoFinalAlumno(evaluaciones, resultados, {
      asistencias: 30, presentes: 29, tardes: 2, ausentes: 68,
    }).condicionFinal).toBe("regular");
  });

  it.each([
    ["presentado", true, "regular"],
    ["error", true, "regular"],
    ["pendiente", true, "libre"],
    ["presentado", false, "libre"],
  ] as const)("cuenta los parciales entregados para llegar a tres (%s, TP entregado %s)", (estadoP2, conTp, condicion) => {
    const resultados = celdas(estadoP2, 8).filter(({ assessmentId }) =>
      assessmentId === "p1" || assessmentId === "p2" || (conTp && assessmentId === "tp1"),
    );
    expect(resultadoFinalAlumno(evaluaciones, resultados, {
      asistencias: 10, presentes: 10, tardes: 0, ausentes: 0,
    }).condicionFinal).toBe(condicion);
  });

  it.each([
    [3.5, "pendiente", "libre"],
    [4, "pendiente", "regular"],
    [7.5, "pendiente", "regular"],
    [3.5, "error", "regular"],
    [8, "falla", "regular"],
    [7.5, "presentado", "regular"],
    [8, "presentado", "promocionado"],
  ] as const)("con P1 %s y P2 en estado %s queda %s", (notaP1, estadoP2, condicion) => {
    const resultado = resultadoFinalAlumno(evaluaciones, celdas(estadoP2, notaP1, "presentado"), {
      asistencias: 10, presentes: 10, tardes: 0, ausentes: 0,
    });
    expect(resultado.condicionFinal).toBe(condicion);
  });
});
