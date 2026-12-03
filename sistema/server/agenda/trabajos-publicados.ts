import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

import { repositorioDeRemote } from "./github-pr.js";
import { normalizar_identificador_enunciado } from "./publicar-enunciado-trabajo.js";

const exec = promisify(execFile);
const ramaPrincipal = "refs/remotes/origin/main";

function claveTrabajo(titulo: string): string {
  const clave = normalizar_identificador_enunciado(titulo);
  if (clave === "2doparcial" || clave === "segundoparcial") return "tp5";
  return clave.replace(/^tp0+(\d+)$/u, "tp$1");
}

export async function enlacesDeTrabajosPublicados(
  legajo: string,
  titulos: string[],
  root = path.resolve(process.cwd(), ".."),
): Promise<Map<string, string>> {
  const enlaces = new Map<string, string>();
  const git = async (...args: string[]) =>
    (await exec("git", args, { cwd: root, timeout: 3_000 })).stdout;

  try {
    const [remote, ref] = await Promise.all([
      git("remote", "get-url", "origin"),
      git("symbolic-ref", "--quiet", "refs/remotes/origin/HEAD")
        .then((output) => output.trim())
        .catch(() => ramaPrincipal),
    ]);
    const { owner, repo } = repositorioDeRemote(remote);
    const rama = ref.slice("refs/remotes/origin/".length);
    // Leer el árbol del remoto permite ignorar archivos y commits locales.
    const commit = (await git("rev-parse", "--verify", ref)).trim();
    const directorio = `${commit}:practicos`;
    const alumnos = await git("ls-tree", "-z", "-d", "--name-only", directorio);
    const carpetasAlumno = alumnos.split("\0").filter((carpeta) =>
      carpeta.match(/^(\d+)(?:\s*-\s*.+)?$/u)?.[1] === legajo,
    );
    if (carpetasAlumno.length !== 1) return enlaces;

    const [alumno] = carpetasAlumno;
    const trabajos = await git("ls-tree", "-z", "-d", "--name-only", `${directorio}/${alumno}`);
    const carpetas = trabajos.split("\0").filter(Boolean);
    for (const titulo of titulos) {
      const clave = claveTrabajo(titulo);
      const coincidencias = carpetas.filter((carpeta) => claveTrabajo(carpeta) === clave);
      if (coincidencias.length !== 1) continue;
      const url = [owner, repo, "tree", ...rama.split("/"), "practicos", alumno, coincidencias[0]]
        .map(encodeURIComponent)
        .join("/");
      enlaces.set(titulo, `https://github.com/${url}`);
    }
  } catch {
    // Si no hay una copia sincronizada, la ficha sigue mostrando los trabajos.
  }
  return enlaces;
}
