import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { generarArchivoAlumnosMd } from "../server/agenda/generar-archivo-alumnos-md.js";
import { requireUserEmail } from "../server/agenda/store.js";

export default defineAction({
  description: "Generar alumnos.md con los datos del padrón, las notas y la condición final guardadas en la base.",
  schema: z.object({}),
  http: { method: "GET" },
  readOnly: true,
  agentTool: false,
  run: (_args, ctx) => generarArchivoAlumnosMd(requireUserEmail(ctx?.userEmail), "alumnos"),
});
