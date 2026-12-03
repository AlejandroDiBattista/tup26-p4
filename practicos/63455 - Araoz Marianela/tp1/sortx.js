#!/usr/bin/env node
"use strict";

const fs = require("fs");

const HELP = `
sortx — Ordena archivos de texto delimitados

USO:
    sortx <origen> <destino> [opciones]

ARGUMENTOS:
    origen              Archivo que se desea ordenar.
    destino             Archivo donde se guardará el resultado.

OPCIONES:
    -b, --by <criterio> Criterio de ordenamiento. Se puede repetir.
                        Formato: campo[:tipo[:orden]]
                        tipo: alpha (predeterminado) o num
                        orden: asc (predeterminado) o desc

    -d, --delimiter <c> Delimitador de un solo carácter.
                        Predeterminado: ","
                        Usá "\\t" para archivos separados por tabulaciones.

    -nh, --no-header    Indica que el archivo no tiene encabezado.
                        Los campos se identifican mediante índices desde cero.

    -h, --help          Muestra esta ayuda.

EJEMPLOS:
    sortx empleados.csv ordenados.csv -b apellido
    sortx empleados.csv salarios.csv -b salario:num:desc
    sortx empleados.csv resultado.csv -b departamento -b salario:num:desc
    sortx datos.csv resultado.csv -nh -b 2:num:desc
    sortx datos.tsv salida.tsv -d "\\t" -b nombre
`;

function parseCriterion(rawCriterion) {
  if (typeof rawCriterion !== "string" || rawCriterion.trim() === "") {
    throw new Error("El criterio de ordenamiento no puede estar vacío.");
  }

  const parts = rawCriterion.split(":");
  if (parts.length > 3) {
    throw new Error(
      `Criterio inválido "${rawCriterion}". Formato esperado: campo[:tipo[:orden]].`
    );
  }

  const name = parts[0];
  if (!name) {
    throw new Error(
      `El nombre o índice del campo no puede estar vacío en "${rawCriterion}".`
    );
  }

  const rawType = parts[1] === undefined || parts[1] === "" ? "alpha" : parts[1];
  const rawOrder = parts[2] === undefined || parts[2] === "" ? "asc" : parts[2];

  let numeric;
  if (rawType === "alpha") {
    numeric = false;
  } else if (rawType === "num") {
    numeric = true;
  } else {
    throw new Error(
      `Tipo de ordenamiento inválido "${rawType}" en "${rawCriterion}". Use "alpha" o "num".`
    );
  }

  let descending;
  if (rawOrder === "asc") {
    descending = false;
  } else if (rawOrder === "desc") {
    descending = true;
  } else {
    throw new Error(
      `Dirección de ordenamiento inválida "${rawOrder}" en "${rawCriterion}". Use "asc" o "desc".`
    );
  }

  return { name, numeric, descending };
}

function parseDelimiter(rawDelimiter) {
  if (rawDelimiter === "\\t") {
    return "\t";
  }
  const chars = [...rawDelimiter];
  if (chars.length !== 1) {
    throw new Error(
      `El delimitador debe ser un único carácter, se recibió: "${rawDelimiter}".`
    );
  }
  return rawDelimiter;
}

/**
 * 1. parseArgs → leer los argumentos y construir la configuración
 */
function parseArgs(argv) {
  const args = argv.slice(2);

  if (args.includes("-h") || args.includes("--help")) {
    return { help: true };
  }

  const positionals = [];
  let delimiter = ",";
  let noHeader = false;
  const sortFields = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === "-b" || arg === "--by") {
      if (i + 1 >= args.length) {
        throw new Error(`La opción ${arg} requiere un valor.`);
      }
      sortFields.push(parseCriterion(args[++i]));
    } else if (arg.startsWith("--by=")) {
      sortFields.push(parseCriterion(arg.slice("--by=".length)));
    } else if (arg === "-d" || arg === "--delimiter") {
      if (i + 1 >= args.length) {
        throw new Error(`La opción ${arg} requiere un valor.`);
      }
      delimiter = parseDelimiter(args[++i]);
    } else if (arg.startsWith("--delimiter=")) {
      delimiter = parseDelimiter(arg.slice("--delimiter=".length));
    } else if (arg === "-nh" || arg === "--no-header") {
      noHeader = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Opción desconocida: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  if (positionals.length < 1) {
    throw new Error("Falta el archivo de origen y el archivo de destino.");
  }
  if (positionals.length < 2) {
    throw new Error("Falta el archivo de destino.");
  }
  if (positionals.length > 2) {
    throw new Error(
      `Se recibieron argumentos posicionales inesperados: ${positionals.slice(2).join(", ")}`
    );
  }
  if (sortFields.length === 0) {
    throw new Error("Debe especificar al menos un criterio con -b o --by.");
  }

  return {
    help: false,
    config: {
      inputFile: positionals[0],
      outputFile: positionals[1],
      delimiter,
      noHeader,
      sortFields,
    },
  };
}

/**
 * 2. readInput → leer el archivo de origen
 */
function readInput(inputFile) {
  try {
    return fs.readFileSync(inputFile, "utf8");
  } catch (err) {
    throw new Error(
      `No se pudo leer el archivo de origen "${inputFile}": ${err.message}`
    );
  }
}

/**
 * 3. parseDelimited → convertir el texto en filas y columnas
 */
function parseDelimited(text, delimiter, noHeader) {
  if (text.includes('"')) {
    throw new Error(
      "El archivo contiene comillas dobles, las cuales no están admitidas."
    );
  }

  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const trimmedEnd = normalized.endsWith("\n")
    ? normalized.slice(0, -1)
    : normalized;

  if (trimmedEnd.length === 0) {
    throw new Error("El archivo de origen está vacío.");
  }

  const lines = trimmedEnd.split("\n");
  const rows = lines.map((line, idx) => {
    const fields = line.split(delimiter);
    return { lineNumber: idx + 1, fields };
  });

  const expectedCount = rows[0].fields.length;
  for (const row of rows) {
    if (row.fields.length !== expectedCount) {
      throw new Error(
        `La fila ${row.lineNumber} tiene ${row.fields.length} campos, pero se esperaban ${expectedCount}.`
      );
    }
  }

  const allRows = rows.map((r) => r.fields);

  if (noHeader) {
    return {
      header: null,
      rows: allRows,
      columnCount: expectedCount,
    };
  }

  return {
    header: allRows[0],
    rows: allRows.slice(1),
    columnCount: expectedCount,
  };
}

function resolveFieldIndex(criterion, header, columnCount, noHeader) {
  if (noHeader) {
    if (!/^\d+$/.test(criterion.name)) {
      throw new Error(
        `Con --no-header el campo "${criterion.name}" debe ser un índice numérico no negativo.`
      );
    }
    const index = Number(criterion.name);
    if (index < 0 || index >= columnCount) {
      throw new Error(
        `El índice de columna ${index} está fuera de rango (total de columnas: ${columnCount}).`
      );
    }
    return index;
  }

  const index = header.indexOf(criterion.name);
  if (index === -1) {
    throw new Error(`El campo "${criterion.name}" no existe en el encabezado.`);
  }
  return index;
}

function parseStrictNumber(rawValue, fieldLabel, rowIndex) {
  const trimmed = rawValue.trim();
  if (trimmed === "" || !/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    throw new Error(
      `Valor no numérico "${rawValue}" en la fila ${rowIndex + 1} para el campo "${fieldLabel}".`
    );
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    throw new Error(
      `Valor numérico no finito "${rawValue}" en la fila ${rowIndex + 1} para el campo "${fieldLabel}".`
    );
  }
  return num;
}

/**
 * 4. sortRows → ordenar las filas
 */
function sortRows(parsedData, sortFields, noHeader) {
  const { header, rows, columnCount } = parsedData;

  const resolvedCriteria = sortFields.map((criterion) => {
    const colIndex = resolveFieldIndex(criterion, header, columnCount, noHeader);
    return {
      ...criterion,
      colIndex,
    };
  });

  const decoratedRows = rows.map((fields, rowIndex) => {
    const numericValues = {};
    for (const crit of resolvedCriteria) {
      if (crit.numeric) {
        numericValues[crit.colIndex] = parseStrictNumber(
          fields[crit.colIndex],
          crit.name,
          rowIndex
        );
      }
    }
    return { fields, rowIndex, numericValues };
  });

  decoratedRows.sort((a, b) => {
    for (const crit of resolvedCriteria) {
      const idx = crit.colIndex;
      let cmp = 0;

      if (crit.numeric) {
        const valA = a.numericValues[idx];
        const valB = b.numericValues[idx];
        if (valA < valB) cmp = -1;
        else if (valA > valB) cmp = 1;
        else cmp = 0;
      } else {
        const strA = a.fields[idx];
        const strB = b.fields[idx];
        cmp = strA.localeCompare(strB, "es", { sensitivity: "base" });
        if (cmp === 0 && strA !== strB) {
          cmp = strA < strB ? -1 : 1;
        }
      }

      if (cmp !== 0) {
        return crit.descending ? -cmp : cmp;
      }
    }

    return a.rowIndex - b.rowIndex;
  });

  return decoratedRows.map((item) => item.fields);
}

/**
 * 5. serialize → reconstruir el texto delimitado
 */
function serialize(header, sortedRows, delimiter) {
  const outputLines = [];
  if (header !== null) {
    outputLines.push(header.join(delimiter));
  }
  for (const row of sortedRows) {
    outputLines.push(row.join(delimiter));
  }
  return outputLines.join("\n") + "\n";
}

/**
 * 6. writeOutput → escribir el archivo de destino
 */
function writeOutput(outputFile, content) {
  try {
    fs.writeFileSync(outputFile, content, "utf8");
  } catch (err) {
    throw new Error(
      `No se pudo escribir el archivo de destino "${outputFile}": ${err.message}`
    );
  }
}

function main() {
  try {
    const parsedArgs = parseArgs(process.argv);
    if (parsedArgs.help) {
      console.log(HELP);
      process.exit(0);
    }

    const { config } = parsedArgs;
    const rawText = readInput(config.inputFile);
    const parsedData = parseDelimited(rawText, config.delimiter, config.noHeader);
    const sortedRows = sortRows(parsedData, config.sortFields, config.noHeader);
    const outputText = serialize(parsedData.header, sortedRows, config.delimiter);
    writeOutput(config.outputFile, outputText);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();