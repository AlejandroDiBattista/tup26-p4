#!/usr/bin/env node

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
                        Usá "\t" para archivos separados por tabulaciones.

    -nh, --no-header    Indica que el archivo no tiene encabezado.
                        Los campos se identifican mediante índices desde cero.

    -h, --help          Muestra esta ayuda.

EJEMPLOS:
    sortx empleados.csv ordenados.csv -b apellido
    sortx empleados.csv salarios.csv -b salario:num:desc
    sortx empleados.csv resultado.csv -b departamento -b salario:num:desc
    sortx datos.csv resultado.csv -nh -b 2:num:desc
    sortx datos.tsv salida.tsv -d "\t" -b nombre
`

// Escribir aqui la solución al enunciado.
import fs from 'node:fs';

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

function fail(message) {
  throw new Error(message);
}


function parseArgs(args) {
  if (args.includes('-h') || args.includes('--help')) {
    return { help: true };
  }

  const config = {
    inputFile: null,
    outputFile: null,
    delimiter: ',',
    noHeader: false,
    sortFields: []
  };

  const positional = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    if (arg === '-b' || arg === '--by') {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('-')) {
        fail(`La opción ${arg} requiere un criterio.`);
      }
      i += 1;

      const parts = value.split(':');
      if (parts.length > 3 || parts[0].trim() === '') {
        fail(`Criterio de ordenamiento inválido: "${value}".`);
      }

      const [name, type = 'alpha', order = 'asc'] = parts;
      if (type !== 'alpha' && type !== 'num') {
        fail(`Tipo de ordenamiento inválido: "${type}".`);
      }
      if (order !== 'asc' && order !== 'desc') {
        fail(`Orden inválido: "${order}".`);
      }

      config.sortFields.push({
        name,
        numeric: type === 'num',
        descending: order === 'desc'
      });
    } else if (arg === '-d' || arg === '--delimiter') {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('-')) {
        fail(`La opción ${arg} requiere un delimitador.`);
      }
      i += 1;
      config.delimiter = value === '\\t' ? '\t' : value;
    } else if (arg === '-nh' || arg === '--no-header') {
      config.noHeader = true;
    } else if (arg.startsWith('-')) {
      fail(`Opción desconocida: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length < 1) {
    fail('Falta el archivo de origen.');
  }
  if (positional.length < 2) {
    fail('Falta el archivo de destino.');
  }
  if (positional.length > 2) {
    fail(`Argumentos adicionales no reconocidos: ${positional.slice(2).join(' ')}.`);
  }
  if (config.sortFields.length === 0) {
    fail('No se especificó ningún criterio --by.');
  }
  if ([...config.delimiter].length !== 1) {
    fail('El delimitador debe ser un único carácter.');
  }

  config.inputFile = positional[0];
  config.outputFile = positional[1];
  return config;
}


function readInput(filePath) {
  if (!fs.existsSync(filePath)) {
    fail(`El archivo de origen no existe: ${filePath}`);
  }
  try {
    return fs.readFileSync(filePath, 'utf8').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  } catch (error) {
    fail(`No se pudo leer el archivo de origen "${filePath}": ${error.message}`);
  }
}


function parseDelimited(text, delimiter, noHeader) {
  if (text.includes('"')) {
    fail('La entrada contiene comillas dobles, que no están admitidas.');
  }

  let textWithoutFinalNewline = text;
  if (textWithoutFinalNewline.endsWith('\n')) {
    textWithoutFinalNewline = textWithoutFinalNewline.slice(0, -1);
  }

  if (textWithoutFinalNewline === '') {
    return { header: noHeader ? [] : null, rows: [] };
  }

  const rows = textWithoutFinalNewline.split('\n').map(line => line.split(delimiter));
  const columnCount = rows[0].length;

  rows.forEach((row, index) => {
    if (row.length !== columnCount) {
      fail(`La fila ${index + 1} tiene ${row.length} campos; se esperaban ${columnCount}.`);
    }
  });

  if (noHeader) {
    return {
      header: rows[0].map((_, index) => String(index)),
      rows
    };
  }

  return {
    header: rows.shift(),
    rows
  };
}


function sortRows(header, rows, sortFields, noHeader) {
  const fields = sortFields.map(field => {
    let index;

    if (noHeader && /^\d+$/.test(field.name)) {
      index = Number(field.name);
    } else {
      index = header.indexOf(field.name);
    }

    if (index < 0 || index >= header.length) {
      fail(`El campo solicitado no existe: ${field.name}`);
    }

    return { ...field, index };
  });

  fields.forEach(field => {
    if (field.numeric) {
      rows.forEach((row, rowIndex) => {
        const value = row[field.index].trim();
        if (value === '' || !Number.isFinite(Number(value))) {
          fail(`El campo numérico "${field.name}" contiene un valor no numérico en la fila ${rowIndex + 1}.`);
        }
      });
    }
  });

  const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: false });

  const sorted = [...rows].sort((a, b) => {
    for (const field of fields) {
      const valueA = a[field.index];
      const valueB = b[field.index];
      let comparison;

      if (field.numeric) {
        comparison = Number(valueA) - Number(valueB);
      } else {
        comparison = collator.compare(valueA, valueB);
      }

      if (comparison !== 0) {
        return field.descending ? -comparison : comparison;
      }
    }
    return 0;
  });

  return sorted;
}


function serialize(header, rows, delimiter, noHeader) {
  const lines = noHeader ? [] : [header.join(delimiter)];
  for (const row of rows) {
    lines.push(row.join(delimiter));
  }
  return lines.join('\n');
}


function writeOutput(filePath, text) {
  try {
    fs.writeFileSync(filePath, text, 'utf8');
  } catch (error) {
    fail(`No se pudo escribir el archivo de destino "${filePath}": ${error.message}`);
  }
}

function main() {
  const config = parseArgs(process.argv.slice(2));

  if (config.help) {
    console.log(HELP);
    return;
  }

  const text = readInput(config.inputFile);
  const parsed = parseDelimited(text, config.delimiter, config.noHeader);
  const sortedRows = sortRows(parsed.header, parsed.rows, config.sortFields, config.noHeader);
  const output = serialize(parsed.header, sortedRows, config.delimiter, config.noHeader);
  writeOutput(config.outputFile, output);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}

