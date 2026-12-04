import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { generarArchivoAlumnosMd } from "../server/agenda/generar-archivo-alumnos-md.js";
import { requireUserEmail } from "../server/agenda/store.js";

export default defineAction({
  description: "Generar resultado.md con las columnas académicas de alumnos.md, sin teléfono ni GitHub.",
  schema: z.object({}),
  http: { method: "GET" },
  readOnly: true,
  agentTool: false,
  run: (_args, ctx) => generarArchivoAlumnosMd(requireUserEmail(ctx?.userEmail), "resultado"),
});
