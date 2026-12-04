#!/usr/bin/env node
import React, { useEffect, useMemo, useState } from 'react';
import { render, Box, Text, useInput, useApp, useStdout } from 'ink';
import fs from 'node:fs';
import path from 'node:path';

const h = React.createElement;

function parseCSV(content) {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  if (lines.at(-1) === '') lines.pop();
  if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) {
    throw new Error('El archivo está vacío.');
  }
  const rows = lines.map((line, index) => {
    if (line.includes('"')) throw new Error(`La fila ${index + 1} contiene comillas; este editor usa CSV simple.`);
    return line.split(',');
  });
  const count = rows[0].length;
  if (count === 0 || rows.some(row => row.length !== count)) {
    throw new Error('Todas las filas deben tener la misma cantidad de columnas.');
  }
  return rows;
}

function serializeCSV(rows) {
  return rows.map(row => row.join(',')).join('\n') + '\n';
}

function readCSV(file) {
  try {
    return parseCSV(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`No se pudo abrir "${file}": ${error.message}`);
  }
}

function writeCSV(file, rows) {
  try {
    fs.writeFileSync(file, serializeCSV(rows), 'utf8');
  } catch (error) {
    throw new Error(`No se pudo guardar "${file}": ${error.message}`);
  }
}

function App({ initialFile }) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('Sin archivo');
  const [row, setRow] = useState(1);
  const [col, setCol] = useState(0);
  const [mode, setMode] = useState(initialFile ? 'loading' : 'open');
  const [prompt, setPrompt] = useState(initialFile || '');
  const [message, setMessage] = useState('');
  const [editValue, setEditValue] = useState('');
  const [visibleRows, setVisibleRows] = useState(10);
  const [visibleCols, setVisibleCols] = useState(5);

  const columnCount = rows[0]?.length ?? 0;
  const dataCount = Math.max(0, rows.length - 1);

  useEffect(() => {
    if (initialFile) {
      try {
        setRows(readCSV(initialFile));
        setFileName(path.basename(initialFile));
        setRow(1);
        setCol(0);
        setMode('view');
        setMessage(`Archivo abierto: ${initialFile}`);
      } catch (error) {
        setMessage(error.message);
        setMode('prompt-open');
        setPrompt(initialFile);
      }
    } else {
      setMode('prompt-open');
    }
  }, [initialFile]);

  useEffect(() => {
    const height = stdout?.rows ?? 24;
    const width = stdout?.columns ?? 80;
    setVisibleRows(Math.max(3, Math.min(12, height - 10)));
    setVisibleCols(Math.max(1, Math.min(columnCount || 1, Math.floor((width - 12) / 18))));
  }, [stdout?.rows, stdout?.columns, columnCount]);

  const view = useMemo(() => {
    if (!rows.length) return { startRow: 0, startCol: 0, shown: [] };
    const startRow = Math.max(1, Math.min(row - Math.floor(visibleRows / 2), Math.max(1, rows.length - visibleRows)));
    const startCol = Math.max(0, Math.min(col - Math.floor(visibleCols / 2), Math.max(0, columnCount - visibleCols)));
    const endRow = Math.min(rows.length, startRow + visibleRows);
    const shown = [];
    for (let r = startRow; r < endRow; r++) shown.push({ index: r, values: rows[r].slice(startCol, startCol + visibleCols) });
    return { startRow, startCol, shown };
  }, [rows, row, col, visibleRows, visibleCols, columnCount]);

  function beginPrompt(nextMode) {
    setMode(nextMode);
    setPrompt(nextMode === 'prompt-save' ? (fileName === 'Sin archivo' ? '' : fileName) : '');
    setMessage('');
  }

  function submitPrompt() {
    const target = prompt.trim();
    if (!target) {
      setMessage('Debes escribir un nombre de archivo.');
      return;
    }
    if (mode === 'prompt-open') {
      try {
        const loaded = readCSV(target);
        setRows(loaded);
        setFileName(path.basename(target));
        setRow(1);
        setCol(0);
        setMode('view');
        setMessage(`Archivo abierto: ${target}`);
      } catch (error) {
        setMessage(error.message);
      }
    } else if (mode === 'prompt-save') {
      if (!rows.length) {
        setMessage('No hay datos para guardar.');
        return;
      }
      try {
        writeCSV(target, rows);
        setFileName(path.basename(target));
        setMode('view');
        setMessage(`Guardado correctamente: ${target}`);
      } catch (error) {
        setMessage(error.message);
      }
    }
  }

  function sortSelected(descending) {
    if (!rows.length || columnCount === 0) return;
    const header = rows[0];
    const data = rows.slice(1).map((values, index) => ({ values, index }));
    data.sort((a, b) => {
      const result = String(a.values[col] ?? '').localeCompare(String(b.values[col] ?? ''), 'es', { sensitivity: 'base', numeric: true });
      return (descending ? -result : result) || a.index - b.index;
    });
    setRows([header, ...data.map(item => item.values)]);
    setMessage(`Ordenado por "${header[col]}" (${descending ? 'descendente' : 'ascendente'}).`);
  }

  useInput((input, key) => {
    if (mode === 'prompt-open' || mode === 'prompt-save') {
      if (key.escape) {
        setMode(rows.length ? 'view' : 'view');
        setMessage('Acción cancelada.');
      } else if (key.return) {
        submitPrompt();
      } else if (key.backspace || key.delete) {
        setPrompt(value => value.slice(0, -1));
      } else if (input && !key.ctrl && !key.meta) {
        setPrompt(value => value + input);
      }
      return;
    }

    if (mode === 'editing') {
      if (key.escape) {
        setMode('view');
        setMessage('Edición cancelada.');
      } else if (key.return) {
        setRows(current => current.map((values, r) => r === row
          ? values.map((value, c) => c === col ? editValue : value)
          : values));
        setMode('view');
        setMessage('Celda actualizada. Presiona G para guardar.');
      } else if (key.backspace || key.delete) {
        setEditValue(value => value.slice(0, -1));
      } else if (input && !key.ctrl && !key.meta) {
        setEditValue(value => value + input);
      }
      return;
    }

    if (key.escape) {
      exit();
    } else if (key.upArrow) {
      setRow(value => Math.max(1, value - 1));
    } else if (key.downArrow) {
      setRow(value => Math.min(Math.max(1, rows.length - 1), value + 1));
    } else if (key.leftArrow) {
      setCol(value => Math.max(0, value - 1));
    } else if (key.rightArrow) {
      setCol(value => Math.min(Math.max(0, columnCount - 1), value + 1));
    } else if (input.toLowerCase() === 'a') {
      beginPrompt('prompt-open');
    } else if (input.toLowerCase() === 'g') {
      beginPrompt('prompt-save');
    } else if (key.return && rows.length && row > 0) {
      setEditValue(rows[row][col] ?? '');
      setMode('editing');
    } else if (input === '<') {
      sortSelected(false);
    } else if (input === '>') {
      sortSelected(true);
    }
  });

  const selectedValue = rows[row]?.[col] ?? '';
  const cellWidth = 16;
  const tableRows = [];

  if (rows.length) {
    tableRows.push(h(Box, { key: 'header', flexDirection: 'row' },
      h(Box, { width: 5 }, h(Text, { bold: true, color: 'gray' }, '#')),
      ...view.shown.length >= 0 ? rows[0].slice(view.startCol, view.startCol + visibleCols).map((value, i) =>
        h(Box, { key: `head-${i}`, width: cellWidth }, h(Text, { bold: true, color: 'cyan' }, String(value).slice(0, cellWidth - 1)))
      ) : []
    ));
    for (const item of view.shown) {
      tableRows.push(h(Box, { key: `row-${item.index}`, flexDirection: 'row' },
        h(Box, { width: 5 }, h(Text, { color: 'gray' }, String(item.index))),
        ...item.values.map((value, i) => {
          const actualCol = view.startCol + i;
          const selected = item.index === row && actualCol === col;
          return h(Box, { key: `cell-${item.index}-${actualCol}`, width: cellWidth },
            h(Text, { inverse: selected, color: selected ? 'black' : undefined, bold: selected }, String(value).slice(0, cellWidth - 1))
          );
        })
      ));
    }
  }

  return h(Box, { flexDirection: 'column', padding: 1, borderStyle: 'round', borderColor: 'cyan' },
    h(Box, { justifyContent: 'space-between' },
      h(Text, { bold: true, color: 'green' }, 'EDITOR DE CSV'),
      h(Text, { color: 'gray' }, fileName)
    ),
    h(Text, { color: 'gray' }, `${dataCount} filas de datos · ${columnCount} columnas`),
    h(Text, { color: 'gray' }, '────────────────────────────────────────────────────────────────'),
    ...tableRows,
    h(Text, { color: 'gray' }, `Vista: filas ${view.startRow || 0}-${Math.min(rows.length - 1, view.startRow + visibleRows - 1)} · columnas ${view.startCol + 1}-${Math.min(columnCount, view.startCol + visibleCols)}`),
    h(Text, { color: 'yellow' }, `Seleccionada: fila ${row}, columna ${col + 1} (${rows[0]?.[col] ?? '—'}) = "${selectedValue}"`),
    mode === 'prompt-open' || mode === 'prompt-save'
      ? h(Box, { flexDirection: 'column', marginTop: 1 },
          h(Text, { bold: true, color: 'cyan' }, mode === 'prompt-open' ? 'Abrir archivo CSV' : 'Guardar archivo CSV'),
          h(Text, null, `Nombre: ${prompt}▌`),
          h(Text, { color: 'gray' }, 'Enter: confirmar · Esc: cancelar')
        )
      : null,
    mode === 'editing'
      ? h(Box, { flexDirection: 'column', marginTop: 1 },
          h(Text, { bold: true, color: 'cyan' }, 'Editar celda'),
          h(Text, null, `Nuevo valor: ${editValue}▌`),
          h(Text, { color: 'gray' }, 'Enter: aceptar · Esc: cancelar')
        )
      : null,
    h(Text, { color: 'gray', marginTop: 1 }, '↑ ↓ ← → mover · A abrir · G guardar · Enter editar · < asc · > desc · Esc salir'),
    message ? h(Text, { color: message.startsWith('No se pudo') || message.startsWith('Error') ? 'red' : 'green' }, message) : null
  );
}

const initialFile = process.argv[2];
render(h(App, { initialFile }));
