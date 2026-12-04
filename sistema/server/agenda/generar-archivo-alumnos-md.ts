import { exportar_alumnos_md, TITULO_ALUMNOS_MD, type TipoExportacionMd } from "./exportar-alumnos-md.js";
import { identificarEvaluaciones } from "./resultado-final.js";
import {
  assessmentGrid,
  attendanceGrid,
  listCourses,
  listStudents,
} from "./store.js";

export async function generarArchivoAlumnosMd(ownerEmail: string, tipo: TipoExportacionMd) {
  const courses = await listCourses(ownerEmail);
  const coursesWithStudents = await Promise.all(
    courses.map(async (course) => {
      const [students, works, attendance] = await Promise.all([
        listStudents(ownerEmail, course.id),
        assessmentGrid(ownerEmail, course.id),
        attendanceGrid(ownerEmail, course.id),
      ]);
      const attendanceByLegajo = new Map(
        attendance.rows.map((row) => [row.legajo, row]),
      );
      const workByLegajo = new Map(works.rows.map((row) => [row.legajo, row]));
      const { primerParcial, segundoParcial, practicos } = identificarEvaluaciones(works.assessments);

      return {
        name: course.name,
        assessments: practicos,
        students: students.map((student) => {
          const asistencia = attendanceByLegajo.get(student.legajo);
          const celdas = workByLegajo.get(student.legajo)?.cells ?? [];
          const p1 = celdas.find((celda) => celda.assessmentId === primerParcial?.id);
          const p2 = celdas.find((celda) => celda.assessmentId === segundoParcial?.id);
          return {
            legajo: student.legajo,
            apellido: student.apellido,
            nombre: student.nombre,
            telefono: student.telefono,
            github: student.github,
            asistencias: asistencia?.asistencias ?? student.clasesPresentes,
            parcial1: p1?.score ?? null,
            parcial2: p2?.score ?? null,
            condicionFinal: p2?.condicionFinal ?? null,
            assessmentStatuses: Object.fromEntries(
              celdas.map((cell) => [cell.assessmentId, cell.status]),
            ),
          };
        }),
      };
    }),
  );

  return {
    filename: `${tipo}.md`,
    content: exportar_alumnos_md(coursesWithStudents, TITULO_ALUMNOS_MD, tipo),
    title: TITULO_ALUMNOS_MD,
    courseCount: coursesWithStudents.length,
    studentCount: coursesWithStudents.reduce(
      (total, course) => total + course.students.length,
      0,
    ),
  };
}
