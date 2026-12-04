import { callAction, useActionMutation, useActionQuery } from "@agent-native/core/client/hooks";
import { useT } from "@agent-native/core/client/i18n";
import {
  IconAddressBook,
  IconChevronDown,
  IconDownload,
  IconPlus,
  IconSearch,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { type MouseEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import { InlineEdit } from "@/components/agenda/InlineEdit";
import { StudentIdentity } from "@/components/agenda/StudentIdentity";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { finalConditionLabels } from "@/lib/final-condition";
import { parseStudentGroupSearch } from "@/lib/student-group-search";
import { cn } from "@/lib/utils";
import type { CondicionFinal } from "../../../server/db/schema.js";

interface Course {
  id: string;
  name: string;
  commission: string | null;
  classroom: string | null;
}

interface Student {
  id: string;
  legajo: string;
  apellido: string;
  nombre: string;
  telefono: string | null;
  github: string | null;
  grupo: number | null;
  clasesPresentes: number;
  course: Course;
}

type WorkStatus = "pendiente" | "error" | "falla" | "presentado";
type StudentFilter = "todos" | CondicionFinal;
const STUDENT_FILTERS = ["todos", "libre", "regular", "promocionado"] as const;

interface WorkGrid {
  primerParcialId: string | null;
  segundoParcialId: string | null;
  assessments: Array<{ id: string; title: string }>;
  rows: Array<{
    legajo: string;
    cells: Array<{
      assessmentId: string;
      status: WorkStatus;
      score: number | null;
      condicionFinal: CondicionFinal | null;
    }>;
  }>;
}

interface ExportResult {
  filename: string;
  content: string;
}

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], {
    type: filename.endsWith(".vcf") ? "text/vcard;charset=utf-8" : "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const exportMessages = {
  "exportar-alumnos-md": ["agenda.studentsExported", "agenda.studentsExportFailed"],
  "exportar-resultado": ["agenda.resultExported", "agenda.resultExportFailed"],
  "exportar-alumnos-vcard": ["agenda.studentsVcardExported", "agenda.studentsVcardExportFailed"],
} as const;

const EMPTY = {
  legajo: "",
  apellido: "",
  nombre: "",
  telefono: "",
  github: "",
  course: "",
};

const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

const STATUS_ICONS: Record<WorkStatus, string> = {
  pendiente: "⚫️",
  error: "🔴",
  falla: "🟡",
  presentado: "🟢",
};

export function StudentsTab({
  courseId,
  showExports = false,
}: {
  courseId?: string;
  showExports?: boolean;
}) {
  const t = useT();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState(courseId ?? "all");
  const [studentFilter, setStudentFilter] = useState<StudentFilter>("todos");
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading } = useActionQuery<{ students: Student[] }>(
    "list-students",
    courseId ? { course: courseId } : {},
  );
  const { data: courseData } = useActionQuery<{ courses: Course[] }>("list-courses");
  const { data: workData } = useActionQuery<WorkGrid>(
    "work-grid",
    courseId ? { course: courseId } : {},
  );
  const upsert = useActionMutation("upsert-student");

  const courses = courseData?.courses ?? [];
  const students = data?.students ?? [];
  const workByLegajo = useMemo(
    () => new Map(workData?.rows.map((row) => [row.legajo, row])),
    [workData],
  );
  const finalConditionByLegajo = useMemo(() => {
    const segundoParcialId = workData?.segundoParcialId;
    return new Map(workData?.rows.map(({ legajo, cells }) => [
      legajo,
      cells.find((cell) => cell.assessmentId === segundoParcialId)?.condicionFinal,
    ]));
  }, [workData]);

  function practicosFor(student: Student) {
    if (!workData) return "…";
    if (workData.assessments.length === 0) return "—";
    const row = workByLegajo.get(student.legajo);
    return workData.assessments
      .map((assessment) => {
        const status = row?.cells.find((cell) => cell.assessmentId === assessment.id)?.status;
        return STATUS_ICONS[status ?? "pendiente"];
      })
      .join("");
  }

  function notaParcial(legajo: string, assessmentId: string | null | undefined) {
    const score = workByLegajo.get(legajo)?.cells.find((cell) => cell.assessmentId === assessmentId)?.score;
    return score?.toFixed(1) ?? "—";
  }

  function finalResultFor(legajo: string) {
    const condition = finalConditionByLegajo.get(legajo);
    return condition ? t(finalConditionLabels[condition]) : "—";
  }

  const visibleStudents = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("es");
    const group = parseStudentGroupSearch(query);
    return students.filter((student) => {
      const matchesCourse = courseFilter === "all" || student.course.id === courseFilter;
      if (!matchesCourse) return false;
      if (!needle) return true;
      if (group !== undefined) return student.grupo === group;
      return [
        student.legajo,
        student.apellido,
        student.nombre,
        student.telefono ?? "",
        student.github ?? "",
        student.course.commission ?? "",
        student.grupo == null ? t("agenda.noStudentGroup") : `${t("agenda.studentGroup")} ${student.grupo}`,
      ].some((value) => value.toLocaleLowerCase("es").includes(needle));
    });
  }, [courseFilter, query, students, t]);

  const studentsByFilter = useMemo(() => {
    const groups: Record<StudentFilter, Student[]> = {
      todos: visibleStudents,
      libre: [],
      regular: [],
      promocionado: [],
    };
    for (const student of visibleStudents) {
      const condition = finalConditionByLegajo.get(student.legajo);
      if (condition) groups[condition].push(student);
    }
    return groups;
  }, [visibleStudents, finalConditionByLegajo]);
  const filteredStudents = studentsByFilter[studentFilter];

  async function handleExport(action: keyof typeof exportMessages) {
    setIsExporting(true);
    const [successMessage, errorMessage] = exportMessages[action];
    try {
      const result = await callAction<ExportResult>(action, {}, { method: "GET" });
      downloadFile(result.filename, result.content);
      toast.success(t(successMessage));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t(errorMessage));
    } finally {
      setIsExporting(false);
    }
  }

  function selectedCourseForCreate() {
    if (courseId) return courseId;
    if (form.course) return form.course;
    if (courseFilter !== "all") return courseFilter;
    return "";
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const selectedCourse = selectedCourseForCreate();
    if (!form.legajo.trim() || !form.apellido.trim() || !form.nombre.trim() || !selectedCourse) {
      toast.error(t("agenda.studentRequiredFieldsWithCourse"));
      return;
    }
    upsert.mutate(
      {
        legajo: form.legajo.trim(),
        apellido: form.apellido.trim(),
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim() || undefined,
        github: form.github.trim() || undefined,
        course: selectedCourse,
      },
      {
        onSuccess: () => {
          setForm(EMPTY);
          setShowForm(false);
          toast.success(t("agenda.studentSaved"));
        },
        onError: (error) => toast.error(error.message),
      },
    );
  }

  function saveField(
    student: Student,
    field: "apellido" | "nombre",
    value: string,
  ) {
    upsert.mutate(
      { legajo: student.legajo, [field]: value },
      { onError: (error) => toast.error(error.message) },
    );
  }

  function openStudentRow(event: MouseEvent<HTMLElement>, legajo: string) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest("a, button, input, select, textarea, label, [contenteditable]")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    void navigate(`/alumnos/${legajo}`);
  }

  return (
    <section aria-labelledby="student-roster-heading">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(16rem,1fr)_12rem]">
          <div className="grid gap-1.5">
            <Label htmlFor="student-search">{t("agenda.searchStudents")}</Label>
            <div className="relative">
              <IconSearch
                aria-hidden="true"
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="student-search"
                name="q"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("agenda.searchStudentsPlaceholder")}
                className="ps-9"
              />
            </div>
          </div>
          {!courseId ? (
            <div className="grid gap-1.5">
              <Label htmlFor="student-course-filter">{t("agenda.course")}</Label>
              <select
                id="student-course-filter"
                value={courseFilter}
                onChange={(event) => setCourseFilter(event.target.value)}
                className={selectClass}
              >
                <option value="all">{t("agenda.allCourses")}</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.commission ?? course.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {showExports ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  disabled={isExporting || students.length === 0}
                  aria-label={t("agenda.exportStudentsMenu")}
                >
                  <IconDownload aria-hidden="true" />
                  {t("agenda.exportStudents")}
                  <IconChevronDown aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => void handleExport("exportar-alumnos-md")}>
                  <IconDownload aria-hidden="true" />
                  {t("agenda.exportStudentsMd")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void handleExport("exportar-resultado")}>
                  <IconDownload aria-hidden="true" />
                  {t("agenda.exportResult")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void handleExport("exportar-alumnos-vcard")}>
                  <IconAddressBook aria-hidden="true" />
                  {t("agenda.exportStudentsVcard")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <Button onClick={() => setShowForm(true)} disabled={showForm}>
            <IconPlus aria-hidden="true" />
            {t("agenda.addStudent")}
          </Button>
        </div>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="mb-6 grid gap-4 border-y border-border bg-muted/30 px-1 py-5 sm:grid-cols-2 xl:grid-cols-6"
        >
          {(
            [
              ["legajo", "agenda.legajo", "numeric", undefined],
              ["apellido", "agenda.apellido", undefined, "family-name"],
              ["nombre", "agenda.nombre", undefined, "given-name"],
              ["telefono", "agenda.telefono", "tel", "tel"],
              ["github", "agenda.github", undefined, "off"],
            ] as const
          ).map(([field, labelKey, inputMode, autoComplete]) => (
            <div key={field} className="grid gap-1.5">
              <Label htmlFor={`student-${field}`}>{t(labelKey)}</Label>
              <Input
                id={`student-${field}`}
                name={field}
                value={form[field]}
                inputMode={inputMode}
                autoComplete={autoComplete}
                required={field === "legajo" || field === "apellido" || field === "nombre"}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    [field]: event.target.value,
                  }))
                }
                autoFocus={field === "legajo"}
              />
            </div>
          ))}
          {!courseId ? (
            <div className="grid gap-1.5">
              <Label htmlFor="student-course">{t("agenda.course")}</Label>
              <select
                id="student-course"
                name="course"
                required
                value={selectedCourseForCreate()}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    course: event.target.value,
                  }))
                }
                className={selectClass}
              >
                <option value="">{t("agenda.selectCourse")}</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.commission ?? course.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-6">
            <Button type="submit" disabled={upsert.isPending}>
              {upsert.isPending ? t("agenda.saving") : t("agenda.saveStudent")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={() => {
                setForm(EMPTY);
                setShowForm(false);
              }}
              aria-label={t("agenda.cancel")}
              title={t("agenda.cancel")}
            >
              <IconX aria-hidden="true" />
            </Button>
          </div>
        </form>
      ) : null}

      <div className="mb-2 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <h2 id="student-roster-heading" className="text-base font-semibold">
          {t("agenda.studentsTitle")}
        </h2>
        <div
          className="flex flex-wrap items-center gap-1.5 lg:ms-auto"
          role="group"
          aria-label={t("agenda.studentFilters")}
        >
          {STUDENT_FILTERS.map((filter) => {
            const active = studentFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={active}
                onClick={() => setStudentFilter(filter)}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-border bg-muted text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground",
                )}
              >
                {t(filter === "todos" ? "agenda.allStatuses" : finalConditionLabels[filter])}
                <span className="font-mono tabular-nums">{studentsByFilter[filter].length}</span>
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-2" aria-label={t("agenda.loading")}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-11 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="border-y border-dashed border-border py-14 text-center">
          <IconUsers aria-hidden="true" className="mx-auto mb-3 size-7 text-muted-foreground" />
          <p className="font-medium">{t("agenda.noStudentsFound")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {query || courseFilter !== "all" || studentFilter !== "todos"
              ? t("agenda.adjustStudentFilters")
              : t("agenda.noStudentsHint")}
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-border border-y border-border sm:hidden">
            {filteredStudents.map((student) => {
              const fullName = `${student.apellido}, ${student.nombre}`;
              return (
                <article
                  key={student.id}
                  className="cursor-pointer py-4"
                  onClick={(event) => openStudentRow(event, student.legajo)}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <StudentIdentity
                      legajo={student.legajo}
                      name={fullName}
                      href={`/alumnos/${student.legajo}`}
                      className="min-w-0"
                    />
                    <span className="rounded-full border border-border bg-muted/45 px-2.5 py-1 text-xs font-medium text-foreground">
                      {student.course.commission ?? student.course.name}
                    </span>
                  </div>
                  <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-2 text-sm">
                    <dt className="text-muted-foreground">{t("agenda.studentGroup")}</dt>
                    <dd>{student.grupo ?? t("agenda.noStudentGroup")}</dd>
                    <dt className="text-muted-foreground">{t("agenda.classesAttended")}</dt>
                    <dd className="tabular-nums">{student.clasesPresentes}</dd>
                    <dt className="text-muted-foreground">{t("agenda.practicos")}</dt>
                    <dd
                      className="font-mono tracking-tight"
                      aria-label={`${t("agenda.practicos")}: ${practicosFor(student)}`}
                    >
                      {practicosFor(student)}
                    </dd>
                    <dt className="text-muted-foreground">P1</dt>
                    <dd className="tabular-nums">{notaParcial(student.legajo, workData?.primerParcialId)}</dd>
                    <dt className="text-muted-foreground">P2</dt>
                    <dd className="tabular-nums">{notaParcial(student.legajo, workData?.segundoParcialId)}</dd>
                    <dt className="text-muted-foreground">{t("agenda.studentFinalResult")}</dt>
                    <dd>{finalResultFor(student.legajo)}</dd>
                  </dl>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto border-y border-border sm:block">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">{t("agenda.studentsTableCaption")}</caption>
              <thead className="bg-muted/45 text-left">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {t("agenda.studentName")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {t("agenda.course")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {t("agenda.studentGroup")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-medium">
                    {t("agenda.classesAttended")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {t("agenda.practicos")}
                  </th>
                  <th scope="col" className="w-12 px-2 py-2.5 text-end font-medium">P1</th>
                  <th scope="col" className="w-12 px-2 py-2.5 text-end font-medium">P2</th>
                  <th scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium">
                    {t("agenda.studentFinalResult")}
                  </th>
                  <th scope="col" className="w-24 px-3 py-2.5 text-end font-medium">
                    {t("agenda.actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  return (
                    <tr
                      key={student.id}
                      className="cursor-pointer border-t border-border align-middle hover:bg-accent/30"
                      onClick={(event) => openStudentRow(event, student.legajo)}
                    >
                      <td className="px-3 py-2">
                        <StudentIdentity
                          legajo={student.legajo}
                          name={`${student.apellido}, ${student.nombre}`}
                          className="min-w-64"
                          nameContent={
                            <div className="flex min-w-0 items-center gap-1">
                              <InlineEdit
                                value={student.apellido}
                                onSave={(value) => saveField(student, "apellido", value)}
                                label={t("agenda.apellido")}
                                required
                                className="font-medium"
                              />
                              <span aria-hidden="true">,</span>
                              <InlineEdit
                                value={student.nombre}
                                onSave={(value) => saveField(student, "nombre", value)}
                                label={t("agenda.nombre")}
                                required
                              />
                            </div>
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-medium">
                          {student.course.commission ?? student.course.name}
                        </span>
                      </td>
                      <td className="px-3 py-2">{student.grupo ?? t("agenda.noStudentGroup")}</td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {student.clasesPresentes}
                      </td>
                      <td
                        className="px-3 py-2 font-mono text-base tracking-tight"
                        aria-label={`${t("agenda.practicos")}: ${practicosFor(student)}`}
                      >
                        {practicosFor(student)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-end tabular-nums">
                        {notaParcial(student.legajo, workData?.primerParcialId)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-end tabular-nums">
                        {notaParcial(student.legajo, workData?.segundoParcialId)}
                      </td>
                      <td className="px-3 py-2">{finalResultFor(student.legajo)}</td>
                      <td className="px-3 py-2 text-end">
                        <Button asChild variant="ghost" size="sm">
                          <Link
                            to={`/alumnos/${student.legajo}`}
                            aria-label={t("agenda.openStudent", {
                              name: `${student.apellido}, ${student.nombre}`,
                            })}
                          >
                            {t("agenda.openRecord")}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
