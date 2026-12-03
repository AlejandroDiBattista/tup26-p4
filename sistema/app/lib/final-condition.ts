import type { CondicionFinal } from "../../server/db/schema.js";

export const finalConditionLabels: Record<CondicionFinal, string> = {
  libre: "agenda.conditionFree",
  regular: "agenda.conditionRegular",
  promocionado: "agenda.conditionPromoted",
};
