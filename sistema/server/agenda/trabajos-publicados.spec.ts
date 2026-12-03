import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";

import { enlacesDeTrabajosPublicados } from "./trabajos-publicados";

it("enlaza la carpeta publicada del legajo e ignora los trabajos que solo existen localmente", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "tup-trabajos-publicados-"));
  const git = (...args: string[]) => execFileSync("git", [
    "-c", "user.name=Test", "-c", "user.email=test@example.test",
    "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args,
  ], { cwd: root, encoding: "utf8" }).trim();
  async function guardarTrabajo(alumno: string, trabajo: string) {
    const carpeta = path.join(root, "practicos", alumno, trabajo);
    await mkdir(carpeta, { recursive: true });
    await writeFile(path.join(carpeta, "README.md"), "Trabajo práctico\n");
  }

  try {
    git("init", "-b", "principal");
    git("remote", "add", "origin", "git@github.com:example/course.git");
    await guardarTrabajo("63409 - Apellido Ñ", "tp1");
    await guardarTrabajo("63409 - Apellido Ñ", "tp5");
    await guardarTrabajo("634090 - Otro alumno", "tp2");
    git("add", "practicos");
    git("commit", "-m", "Publicados");
    git("update-ref", "refs/remotes/origin/principal", "HEAD");
    git("symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/principal");
    await guardarTrabajo("63409 - Apellido Ñ", "tp2");
    git("add", "practicos");
    git("commit", "-m", "Todavía local");

    const url = "https://github.com/example/course/tree/principal/practicos/63409%20-%20Apellido%20%C3%91";
    expect(await enlacesDeTrabajosPublicados("63409", ["TP 01", "TP 2", "2do Parcial"], root))
      .toEqual(new Map([["TP 01", `${url}/tp1`], ["2do Parcial", `${url}/tp5`]]));
    expect(await enlacesDeTrabajosPublicados("99999", ["TP 1"], root)).toEqual(new Map());
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
