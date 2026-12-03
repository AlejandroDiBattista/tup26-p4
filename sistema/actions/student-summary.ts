import { defineAction } from "@agent-native/core/action";
import { buildDeepLink } from "@agent-native/core/server";
import { z } from "zod";

import { requireUserEmail, studentSummary } from "../server/agenda/store.js";
import { enlacesDeTrabajosPublicados } from "../server/agenda/trabajos-publicados.js";

export default defineAction({
  description:
    "Ficha completa de un alumno con su comisión, trabajos, notas, asistencia y condición final guardada.",
  schema: z.object({
    legajo: z.string().min(1).describe("Legajo del alumno"),
  }),
  http: { method: "GET" },
  readOnly: true,
  run: async (args, ctx) => {
    const ownerEmail = requireUserEmail(ctx?.userEmail);
    const summary = await studentSummary(ownerEmail, args.legajo);
    if (!summary.practicos?.length) return summary;
    const enlaces = await enlacesDeTrabajosPublicados(
      summary.student.legajo,
      summary.practicos.map((work) => work.title),
    );
    return {
      ...summary,
      practicos: summary.practicos.map((work) => ({
        ...work,
        githubUrl: enlaces.get(work.title) ?? null,
      })),
    };
  },
  link: ({ result }) => {
    const data = result as {
      student?: { legajo: string; apellido: string; nombre: string };
      course?: { id: string } | null;
    };
    if (!data?.student?.legajo) return null;
    return {
      url: buildDeepLink({
        view: "alumno",
        params: {
          legajo: data.student.legajo,
          ...(data.course?.id ? { curso: data.course.id } : {}),
        },
      }),
      label: `${data.student.apellido}, ${data.student.nombre}`,
    };
  },
});
