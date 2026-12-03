import type { CondicionFinal, WorkStatus } from "../db/schema.js";
import { normalizar_identificador_enunciado } from "./publicar-enunciado-trabajo.js";

const NOTAS_P2: Record<WorkStatus, number | null> = {
  pendiente: null,
  error: 4,
  falla: 6,
  presentado: 10,
};
const NOTA_MINIMA_APROBACION = 4;
const NOTA_MINIMA_PROMOCION = 8;

interface Evaluacion {
  id: string;
  title: string;
  graded: boolean;
}

export function identificarEvaluaciones(evaluaciones: Evaluacion[]) {
  const parciales = evaluaciones.filter(({ graded }) => graded);
  const segundoParcial = parciales.find(({ title }) =>
    /^(?:segundoparcial|2(?:do|o)?parcial|parcial2|p2)$/u.test(normalizar_identificador_enunciado(title)),
  );
  const primerParcial = parciales.find(({ title }) =>
    /^(?:primer(?:o)?parcial|1(?:er|ro|o)?parcial|parcial1|p1)$/u.test(normalizar_identificador_enunciado(title)),
  ) ?? parciales.find(({ id }) => id !== segundoParcial?.id);
  return {
    primerParcial,
    segundoParcial,
    practicos: evaluaciones.filter(({ graded }) => !graded),
  };
}

interface Celda {
  assessmentId: string;
  status: WorkStatus;
  score: number | null;
}

interface AsistenciaPonderada {
  asistencias: number;
  presentes: number;
  tardes: number;
  ausentes: number;
}

export function resultadoFinalAlumno(
  { primerParcial, segundoParcial, practicos }: ReturnType<typeof identificarEvaluaciones>,
  celdas: Celda[],
  asistencia?: AsistenciaPonderada,
) {
  const parcial1 = celdas.find(({ assessmentId }) => assessmentId === primerParcial?.id)?.score ?? null;
  const estadoParcial2 = celdas.find(({ assessmentId }) => assessmentId === segundoParcial?.id)?.status ?? "pendiente";
  const parcial2 = NOTAS_P2[estadoParcial2];

  const estados = new Map(celdas.map(({ assessmentId, status }) => [assessmentId, status]));
  const estaEntregado = (id: string) => (estados.get(id) ?? "pendiente") !== "pendiente";
  const practicosPresentados = practicos.filter(({ id }) => estaEntregado(id)).length;
  const parcialesPresentados = [primerParcial, segundoParcial]
    .filter((parcial) => parcial && estaEntregado(parcial.id)).length;
  const notas = [parcial1, parcial2];
  const algunParcialAprobado = notas.some((nota) => nota !== null && nota >= NOTA_MINIMA_APROBACION);
  const ambosConNotaDePromocion = notas.every((nota) => nota !== null && nota >= NOTA_MINIMA_PROMOCION);
  let condicionFinal: CondicionFinal = "libre";
  if (practicosPresentados === practicos.length && ambosConNotaDePromocion) {
    condicionFinal = "promocionado";
  } else if (practicosPresentados + parcialesPresentados >= 3 && algunParcialAprobado && asistencia) {
    const computables = asistencia.presentes + asistencia.tardes + asistencia.ausentes;
    // Comparar sin redondear, con los mismos pesos que la grilla de asistencia.
    if (asistencia.asistencias * 10 > computables * 3) condicionFinal = "regular";
  }

  return { parcial1, parcial2, estadoParcial2, condicionFinal };
}
