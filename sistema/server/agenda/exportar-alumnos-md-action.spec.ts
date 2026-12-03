import { expect, it, vi } from "vitest";

import action from "../../actions/exportar-alumnos-md";
import { assessmentGrid, attendanceGrid, listCourses, listStudents } from "./store";

vi.mock("./store.js", () => ({
  assessmentGrid: vi.fn(),
  attendanceGrid: vi.fn(),
  listCourses: vi.fn(),
  listStudents: vi.fn(),
  requireUserEmail: (email: string) => email,
}));

it("exporta P1, P2 y condición tal como se guardaron, con guiones cuando faltan", async () => {
  vi.mocked(listCourses).mockResolvedValue([{ id: "c1", name: "C1" }] as never);
  vi.mocked(listStudents).mockResolvedValue([
    { legajo: "100", apellido: "Uno", nombre: "Alumno", clasesPresentes: 0 },
    { legajo: "200", apellido: "Dos", nombre: "Alumno", clasesPresentes: 0 },
  ] as never);
  vi.mocked(attendanceGrid).mockResolvedValue({ rows: [] } as never);
  vi.mocked(assessmentGrid).mockResolvedValue({
    assessments: [
      { id: "p1", title: "1er Parcial", graded: true },
      { id: "p2", title: "2do Parcial", graded: true },
    ],
    rows: [
      { legajo: "100", cells: [
        { assessmentId: "p1", status: "presentado", score: 9 },
        { assessmentId: "p2", status: "presentado", score: 6.5, condicionFinal: "regular" },
      ] },
      { legajo: "200", cells: [
        { assessmentId: "p2", status: "presentado", score: null, condicionFinal: null },
      ] },
    ],
  } as never);

  const { content } = await action.run({}, { caller: "http", userEmail: "teacher@example.test" });
  expect(content).toMatch(/^100\s.+\s+9\.0\s+6\.5\s+-\s+Regular$/m);
  expect(content).toMatch(/^200\s.+\s+0(?:\s+-){4}$/m);
});
