import { describe, expect, it } from "vitest";

import { exportar_alumnos_md } from "./exportar-alumnos-md";

describe("exportar_alumnos_md", () => {
  it("conserva las columnas de ancho fijo y agrega P1, P2 y condición final", () => {
    const markdown = exportar_alumnos_md([
      {
        name: "Programación 4 - C1",
        assessments: [
          { id: "tp1", title: "TP 1" },
          { id: "tp2", title: "TP 2" },
          { id: "tp3", title: "TP 3" },
          { id: "tp4", title: "TP 4" },
        ],
        students: [
          {
            legajo: "54865",
            apellido: "Cequi",
            nombre: "Sofía",
            telefono: "(381)467-0231",
            github: "sofceq",
            asistencias: 3.5,
            parcial1: 6,
            parcial2: 10,
            condicionFinal: "regular",
            assessmentStatuses: {
              tp1: "pendiente",
              tp2: "error",
              tp3: "falla",
              tp4: "presentado",
            },
          },
          {
            legajo: "63428",
            apellido: "Albornoz",
            nombre: "Tomás Emilio",
            telefono: "(381)548-4231",
            github: null,
            asistencias: 3,
            parcial1: 9.5,
            parcial2: 4,
            condicionFinal: "libre",
            assessmentStatuses: {},
          },
        ],
      },
    ]);

    expect(markdown).toBe(
      [
        "# TUP 2026 - Programación IV",
        "",
        "## C1",
        "```text",
        "Legajo  Nombre y Apellido                         Teléfono        GitHub                     Asistencia       P1    P2  Practicos   Condición final",
        "------  ----------------------------------------  --------------  -------------------------  ----------  -------  ----  ----------  ---------------",
        "54865   Cequi, Sofía                              (381)467-0231   sofceq                     4               6.0  10.0  ⚫️🔴🟡🟢    Regular",
        "63428   Albornoz, Tomás Emilio                    (381)548-4231   -                          3               9.5   4.0  ⚫️⚫️⚫️⚫️    Libre",
        "```",
        "",
      ].join("\n"),
    );
  });

  it("conserva los caracteres literales y muestra guiones para campos vacíos", () => {
    const markdown = exportar_alumnos_md(
      [
        {
          name: "Comisión especial",
          assessments: [],
          students: [
            {
              legajo: "1234567",
              apellido: "Apellido | compuesto",
              nombre: "Nombre\nDoble",
              telefono: null,
              github: null,
              asistencias: 0,
              parcial1: null,
              parcial2: null,
              condicionFinal: null,
              assessmentStatuses: {},
            },
          ],
        },
      ],
      "Materia de prueba",
    );

    expect(markdown).toContain("# Materia de prueba\n\n## Comisión especial\n```text\n");
    expect(markdown).toMatch(/^1234567  Apellido \| compuesto, Nombre Doble +- +- +0(?: +-){4}$/m);
  });
});
