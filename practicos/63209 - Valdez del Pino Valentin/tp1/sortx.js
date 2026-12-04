#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

function showHelp() {
  console.log(`sortx - Ordenador de archivos delimitados

Uso:
  sortx origen destino [-b|--by campo[:tipo[:orden]]]...
        [-d|--delimiter delimitador] [-nh|--no-header] [-h|--help]

Argumentos:
  origen                 Archivo de entrada.
  destino                Archivo de salida.

Opciones:
  -b, --by               Campo por el que ordenar. Se puede repetir.
                         Formato: campo[:alpha|num[:asc|desc]]
  -d, --delimiter        Delimitador de un carácter. Predeterminado: coma.
                         Usa "\\\\t" para representar una tabulación.
  -nh, --no-header       Indica que la primera fila también es un dato.
  -h, --help             Muestra esta ayuda.

Ejemplos:
  sortx empleados.csv ordenados.csv -b apellido
  sortx empleados.csv salarios.csv -b salario:num:desc
  sortx empleados.csv resultado.csv -b departamento -b salario:num:desc
  sortx datos.tsv salida.tsv -d "\\\\t" -b nombre
  sortx datos.csv salida.csv -nh -b 2:num:desc
`);
}

function parseArgs(argv) {
  const config = {
    inputFile: null,
    outputFile: null,
    delimiter: ',',
    noHeader: false,
    sortFields: []
  };

  const positional = [];
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '-nh' || arg === '--no-header') {
      config.noHeader = true;
    } else if (arg === '-b' || arg === '--by') {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('-')) {
        throw new Error(`La opción ${arg} necesita un campo.`);
      }
      config.sortFields.push(parseSortField(argv[++i]));
    } else if (arg.startsWith('--by=')) {
      config.sortFields.push(parseSortField(arg.slice(5)));
    } else if (arg === '-d' || arg === '--delimiter') {
      if (i + 1 >= argv.length) {
        throw new Error(`La opción ${arg} necesita un delimitador.`);
      }
      config.delimiter = normalizeDelimiter(argv[++i]);
    } else if (arg.startsWith('--delimiter=')) {
      config.delimiter = normalizeDelimiter(arg.slice('--delimiter='.length));
    } else if (arg.startsWith('-')) {
      throw new Error(`Opción desconocida: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (help) {
    return { help: true, config };
  }

  if (positional.length < 2) {
    throw new Error('Faltan argumentos: debes indicar el archivo de origen y el de destino.');
  }
  if (positional.length > 2) {
    throw new Error('Hay demasiados argumentos. Se esperan solamente origen y destino.');
  }
  if (config.sortFields.length === 0) {
    throw new Error('Debes indicar al menos un criterio de ordenamiento con -b o --by.');
  }

  [config.inputFile, config.outputFile] = positional;
  return { help: false, config };
}

function normalizeDelimiter(value) {
  const delimiter = value === '\\t' ? '\t' : value;
  if (delimiter.length !== 1) {
    throw new Error('El delimitador debe ser exactamente un carácter. Usa "\\\\t" para tabulación.');
  }
  if (delimiter === '\r' || delimiter === '\n' || delimiter === '"') {
    throw new Error('El delimitador no puede ser un salto de línea ni una comilla doble.');
  }
  return delimiter;
}

function parseSortField(expression) {
  const parts = expression.split(':');
  if (parts.length > 3 || !parts[0]) {
    throw new Error(`Criterio inválido: "${expression}". Usa campo[:tipo[:orden]].`);
  }

  const [name, type = 'alpha', order = 'asc'] = parts;
  if (type !== 'alpha' && type !== 'num') {
    throw new Error(`Tipo inválido en "${expression}". Los tipos permitidos son alpha y num.`);
  }
  if (order !== 'asc' && order !== 'desc') {
    throw new Error(`Orden inválido en "${expression}". Los órdenes permitidos son asc y desc.`);
  }

  return {
    name,
    numeric: type === 'num',
    descending: order === 'desc'
  };
}

function readInput(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new Error(`No se pudo leer el archivo de origen "${filePath}": ${error.message}`);
  }
}

function parseDelimited(content, delimiter) {
  if (content.includes('"')) {
    throw new Error('El archivo contiene comillas dobles; los campos entre comillas no están admitidos.');
  }

  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (normalized.length === 0) {
    throw new Error('El archivo de origen está vacío.');
  }

  const lines = normalized.split('\n');
  if (lines[lines.length - 1] === '') {
    lines.pop();
  }

  const rows = lines.map((line, index) => {
    const row = line.split(delimiter);
    if (row.length === 0) {
      throw new Error(`La fila ${index + 1} está vacía.`);
    }
    return row;
  });

  const expectedCount = rows[0].length;
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i].length !== expectedCount) {
      throw new Error(
        `La fila ${i + 1} tiene ${rows[i].length} campos; se esperaban ${expectedCount}.`
      );
    }
  }

  return rows;
}

function sortRows(rows, config) {
  const header = config.noHeader ? null : rows[0];
  const dataRows = config.noHeader ? rows : rows.slice(1);

  if (dataRows.length === 0) {
    return header ? [header] : [];
  }

  const resolvedFields = config.sortFields.map((field) => {
    let index;

    if (config.noHeader) {
      if (!/^\d+$/.test(field.name)) {
        throw new Error(`Sin encabezado, el campo "${field.name}" debe ser un índice numérico desde cero.`);
      }
      index = Number(field.name);
    } else {
      index = header.indexOf(field.name);
      if (index === -1) {
        throw new Error(`No existe la columna "${field.name}" en el encabezado.`);
      }
    }

    if (!Number.isInteger(index) || index < 0 || index >= rows[0].length) {
      throw new Error(`El campo "${field.name}" no existe. Índices válidos: 0 a ${rows[0].length - 1}.`);
    }

    return { ...field, index };
  });

  // Se validan y preparan todos los valores antes de ordenar, incluso si hay empates.
  const prepared = dataRows.map((row, rowIndex) => ({
    row,
    originalIndex: rowIndex,
    keys: resolvedFields.map((field) => {
      const value = row[field.index];
      if (!field.numeric) return value;

      const numericValue = value.trim() === '' ? NaN : Number(value);
      if (!Number.isFinite(numericValue)) {
        const actualLine = config.noHeader ? rowIndex + 1 : rowIndex + 2;
        throw new Error(
          `El criterio numérico "${field.name}" encontró un valor no numérico "${value}" en la fila ${actualLine}.`
        );
      }
      return numericValue;
    })
  }));

  prepared.sort((a, b) => {
    for (let i = 0; i < resolvedFields.length; i += 1) {
      const field = resolvedFields[i];
      let comparison;

      if (field.numeric) {
        comparison = a.keys[i] - b.keys[i];
      } else {
        comparison = String(a.keys[i]).localeCompare(String(b.keys[i]), undefined, {
          sensitivity: 'base',
          numeric: false
        });
      }

      if (comparison !== 0) {
        return field.descending ? -comparison : comparison;
      }
    }

    // Conserva el orden original cuando todos los criterios producen empate.
    return a.originalIndex - b.originalIndex;
  });

  const sortedData = prepared.map((item) => item.row);
  return header ? [header, ...sortedData] : sortedData;
}

function serialize(rows, delimiter) {
  return rows.map((row) => row.join(delimiter)).join('\n') + '\n';
}

function writeOutput(filePath, content) {
  try {
    fs.writeFileSync(filePath, content, 'utf8');
  } catch (error) {
    throw new Error(`No se pudo escribir el archivo de destino "${filePath}": ${error.message}`);
  }
}

function main() {
  try {
    const parsed = parseArgs(process.argv.slice(2));
    if (parsed.help) {
      showHelp();
      return;
    }

    const { config } = parsed;
    const inputText = readInput(config.inputFile);
    const rows = parseDelimited(inputText, config.delimiter);
    const sortedRows = sortRows(rows, config);
    const outputText = serialize(sortedRows, config.delimiter);
    writeOutput(config.outputFile, outputText);

    console.log(`Archivo ordenado correctamente: ${config.outputFile}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  parseArgs,
  readInput,
  parseDelimited,
  sortRows,
  serialize,
  writeOutput
};
