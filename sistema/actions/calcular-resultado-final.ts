import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { calcularResultadoFinal } from "../server/agenda/calcular-resultado-final.js";
import { requireUserEmail } from "../server/agenda/store.js";

export default defineAction({
  description: "Comprobar TP1 a TP4 para los alumnos de ambas comisiones y devolver un informe de cambios por TP. Si todas las comprobaciones se verifican, guardar la nota de P2 y la condición final.",
  schema: z.object({}),
  run: (_args, ctx) => calcularResultadoFinal(requireUserEmail(ctx?.userEmail)),
});
