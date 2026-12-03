import { beforeEach, expect, it, vi } from "vitest";

import { calcularResultadoFinal } from "./calcular-resultado-final";
import { comprobarTp1 } from "./comprobar-tp1";
import { comprobarTp2 } from "./comprobar-tp2";
import { comprobarTp3 } from "./comprobar-tp3";
import { comprobarTp4 } from "./comprobar-tp4";
import { guardarResultadoFinal } from "./guardar-resultado-final";
import { listAssessments, listStudents } from "./store";

vi.mock("./comprobar-tp1.js", () => ({ comprobarTp1: vi.fn() }));
vi.mock("./comprobar-tp2.js", () => ({ comprobarTp2: vi.fn() }));
vi.mock("./comprobar-tp3.js", () => ({ comprobarTp3: vi.fn() }));
vi.mock("./comprobar-tp4.js", () => ({ comprobarTp4: vi.fn() }));
vi.mock("./guardar-resultado-final.js", () => ({ guardarResultadoFinal: vi.fn() }));
vi.mock("./store.js", () => ({ listAssessments: vi.fn(), listStudents: vi.fn() }));

const owner = "teacher@example.test";
const evaluaciones = [1, 2, 3, 4].map((numero) => ({ id: `tp${numero}`, title: `TP ${numero}` }));
const checkers = [comprobarTp1, comprobarTp2, comprobarTp3, comprobarTp4];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listAssessments).mockResolvedValue(evaluaciones as never);
  vi.mocked(listStudents).mockResolvedValue([{ legajo: "100" }, { legajo: "200" }] as never);
  for (const comprobar of checkers) {
    vi.mocked(comprobar).mockResolvedValue({
      updated: 1, unchanged: 1, failed: 0,
      results: [
        { legajo: "100", previousStatus: "pendiente", status: "presentado" },
        { legajo: "200", previousStatus: "pendiente", status: "pendiente" },
      ],
    });
  }
  vi.mocked(guardarResultadoFinal).mockResolvedValue({
    assessmentId: "p2", total: 2, actualizados: 2, libre: 1, regular: 0, promocionado: 1,
  });
});

it("comprueba todo el padrón antes de guardar el resultado final", async () => {
  vi.mocked(guardarResultadoFinal).mockImplementation(async (_owner, verificados) => {
    checkers.forEach((comprobar, index) => {
      expect(comprobar).toHaveBeenCalledExactlyOnceWith(owner, `tp${index + 1}`, ["100", "200"]);
    });
    expect(verificados).toHaveLength(4);
    expect(verificados[0].estados.get("100")).toBe("presentado");
    return { assessmentId: "p2", total: 2, actualizados: 2, libre: 1, regular: 0, promocionado: 1 };
  });

  const resultado = await calcularResultadoFinal(owner);
  expect(resultado).toMatchObject({ status: "calculated", assessmentId: "p2" });
  expect(resultado.informes.map(({ trabajo }) => trabajo)).toEqual(["tp1", "tp2", "tp3", "tp4"]);
});

it("conserva los cuatro informes y bloquea el cierre ante errores individuales, generales o un TP ausente", async () => {
  vi.mocked(comprobarTp1).mockResolvedValue({
    updated: 0, unchanged: 0, failed: 1, results: [{ legajo: "100", error: "Tiempo agotado" }],
  });
  vi.mocked(listAssessments).mockResolvedValue(evaluaciones.filter(({ id }) => id !== "tp2") as never);
  vi.mocked(comprobarTp3).mockRejectedValue(new Error("Falló la lectura"));

  const resultado = await calcularResultadoFinal(owner);
  expect(resultado).toMatchObject({ status: "blocked", informes: [
    { trabajo: "tp1", informe: { failed: 1 } },
    { trabajo: "tp2", error: expect.stringContaining("TP2") },
    { trabajo: "tp3", error: expect.any(String) },
    { trabajo: "tp4", informe: { updated: 1 } },
  ] });
  expect(guardarResultadoFinal).not.toHaveBeenCalled();
});
