#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const React = require("react");
const { useState, useEffect } = React;

function parseCsvText(rawText) {
  const normalized = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const trimmed = normalized.endsWith("\n") ? normalized.slice(0, -1) : normalized;
  if (!trimmed) {
    throw new Error("El archivo CSV está vacío.");
  }
  const lines = trimmed.split("\n");
  const headers = lines[0].split(",");
  const expectedCols = headers.length;
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length !== expectedCols) {
      throw new Error(
        `La fila ${i + 1} tiene ${cols.length} columnas y se esperaban ${expectedCols}.`
      );
    }
    rows.push(cols);
  }

  return { headers, rows };
}

function serializeCsv(headers, rows) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(row.join(","));
  }
  return lines.join("\n") + "\n";
}

function loadCsvFile(filePath) {
  const resolved = path.resolve(filePath);
  const content = fs.readFileSync(resolved, "utf8");
  const parsed = parseCsvText(content);
  return {
    fileName: filePath,
    headers: parsed.headers,
    rows: parsed.rows,
  };
}

function saveCsvFile(filePath, headers, rows) {
  const resolved = path.resolve(filePath);
  const content = serializeCsv(headers, rows);
  fs.writeFileSync(resolved, content, "utf8");
}

function compareValues(a, b, descending) {
  const numA = Number(a);
  const numB = Number(b);
  const bothNumeric =
    a.trim() !== "" &&
    b.trim() !== "" &&
    !Number.isNaN(numA) &&
    !Number.isNaN(numB) &&
    Number.isFinite(numA) &&
    Number.isFinite(numB);

  let cmp = 0;
  if (bothNumeric) {
    cmp = numA === numB ? 0 : numA < numB ? -1 : 1;
  } else {
    cmp = String(a).localeCompare(String(b), "es", { sensitivity: "base" });
    if (cmp === 0 && a !== b) {
      cmp = a < b ? -1 : 1;
    }
  }
  return descending ? -cmp : cmp;
}

function createApp(ink) {
  const { Box, Text, useInput, useApp } = ink;

  return function App({ initialFile }) {
    const { exit } = useApp();

    const [fileName, setFileName] = useState(initialFile || "sin_archivo.csv");
    const [headers, setHeaders] = useState([]);
    const [rows, setRows] = useState([]);
    const [selectedRow, setSelectedRow] = useState(0);
    const [selectedCol, setSelectedCol] = useState(0);
    const [rowOffset, setRowOffset] = useState(0);
    const [colOffset, setColOffset] = useState(0);

    // mode: "view" | "edit" | "open" | "save"
    const [mode, setMode] = useState("view");
    const [inputBuffer, setInputBuffer] = useState("");
    const [statusMessage, setStatusMessage] = useState("");
    const [isError, setIsError] = useState(false);

    const visibleRowCount = 12;
    const visibleColCount = 5;

    useEffect(() => {
      if (!initialFile) return;
      try {
        const loaded = loadCsvFile(initialFile);
        setFileName(loaded.fileName);
        setHeaders(loaded.headers);
        setRows(loaded.rows);
        setSelectedRow(0);
        setSelectedCol(0);
        setRowOffset(0);
        setColOffset(0);
        setStatusMessage("");
        setIsError(false);
      } catch (err) {
        setStatusMessage(`Error al abrir "${initialFile}": ${err.message}`);
        setIsError(true);
      }
    }, [initialFile]);

    const adjustScroll = (nextRow, nextCol, totalRows, totalCols) => {
      let nextRowOffset = rowOffset;
      if (nextRow < nextRowOffset) {
        nextRowOffset = nextRow;
      } else if (nextRow >= nextRowOffset + visibleRowCount) {
        nextRowOffset = nextRow - visibleRowCount + 1;
      }
      nextRowOffset = Math.max(0, Math.min(nextRowOffset, Math.max(0, totalRows - visibleRowCount)));

      let nextColOffset = colOffset;
      if (nextCol < nextColOffset) {
        nextColOffset = nextCol;
      } else if (nextCol >= nextColOffset + visibleColCount) {
        nextColOffset = nextCol - visibleColCount + 1;
      }
      nextColOffset = Math.max(0, Math.min(nextColOffset, Math.max(0, totalCols - visibleColCount)));

      setRowOffset(nextRowOffset);
      setColOffset(nextColOffset);
    };

    const handleSort = (descending) => {
      if (rows.length === 0 || headers.length === 0) return;
      const sorted = [...rows].sort((a, b) =>
        compareValues(a[selectedCol] ?? "", b[selectedCol] ?? "", descending)
      );
      setRows(sorted);
      setSelectedRow(0);
      setRowOffset(0);
      setStatusMessage(
        `Ordenado por "${headers[selectedCol]}" (${descending ? "descendente" : "ascendente"})`
      );
      setIsError(false);
    };

    useInput((input, key) => {
      if (mode === "view") {
        if (key.escape) {
          exit();
          return;
        }

        if (rows.length > 0 && headers.length > 0) {
          if (key.upArrow) {
            const next = Math.max(0, selectedRow - 1);
            setSelectedRow(next);
            adjustScroll(next, selectedCol, rows.length, headers.length);
            return;
          }
          if (key.downArrow) {
            const next = Math.min(rows.length - 1, selectedRow + 1);
            setSelectedRow(next);
            adjustScroll(next, selectedCol, rows.length, headers.length);
            return;
          }
          if (key.leftArrow) {
            const next = Math.max(0, selectedCol - 1);
            setSelectedCol(next);
            adjustScroll(selectedRow, next, rows.length, headers.length);
            return;
          }
          if (key.rightArrow) {
            const next = Math.min(headers.length - 1, selectedCol + 1);
            setSelectedCol(next);
            adjustScroll(selectedRow, next, rows.length, headers.length);
            return;
          }
          if (input === "<") {
            handleSort(false);
            return;
          }
          if (input === ">") {
            handleSort(true);
            return;
          }
          if (key.return) {
            const currentVal = (rows[selectedRow] && rows[selectedRow][selectedCol]) || "";
            setInputBuffer(currentVal);
            setMode("edit");
            setStatusMessage("");
            setIsError(false);
            return;
          }
        }

        if (input === "a" || input === "A") {
          setInputBuffer("");
          setMode("open");
          setStatusMessage("");
          setIsError(false);
          return;
        }

        if (input === "g" || input === "G") {
          setInputBuffer(fileName || "salida.csv");
          setMode("save");
          setStatusMessage("");
          setIsError(false);
          return;
        }

        return;
      }

      if (key.escape) {
        setMode("view");
        setInputBuffer("");
        setStatusMessage("Acción cancelada.");
        setIsError(false);
        return;
      }

      if (key.return) {
        if (mode === "edit") {
          const cleaned = inputBuffer.replace(/[\r\n,]/g, "");
          const nextRows = rows.map((r, rIdx) =>
            rIdx === selectedRow
              ? r.map((c, cIdx) => (cIdx === selectedCol ? cleaned : c))
              : r
          );
          setRows(nextRows);
          setMode("view");
          setInputBuffer("");
          setStatusMessage("Celda actualizada.");
          setIsError(false);
          return;
        }

        if (mode === "open") {
          const target = inputBuffer.trim();
          if (!target) {
            setStatusMessage("Debe ingresar un nombre de archivo.");
            setIsError(true);
            return;
          }
          try {
            const loaded = loadCsvFile(target);
            setFileName(loaded.fileName);
            setHeaders(loaded.headers);
            setRows(loaded.rows);
            setSelectedRow(0);
            setSelectedCol(0);
            setRowOffset(0);
            setColOffset(0);
            setMode("view");
            setInputBuffer("");
            setStatusMessage(`Archivo "${target}" abierto.`);
            setIsError(false);
          } catch (err) {
            setStatusMessage(`Error al abrir "${target}": ${err.message}`);
            setIsError(true);
          }
          return;
        }

        if (mode === "save") {
          const target = inputBuffer.trim();
          if (!target) {
            setStatusMessage("Debe ingresar un nombre de archivo para guardar.");
            setIsError(true);
            return;
          }
          try {
            saveCsvFile(target, headers, rows);
            setFileName(target);
            setMode("view");
            setInputBuffer("");
            setStatusMessage(`Guardado en "${target}".`);
            setIsError(false);
          } catch (err) {
            setStatusMessage(`Error al guardar "${target}": ${err.message}`);
            setIsError(true);
          }
          return;
        }
      }

      if (key.backspace || key.delete) {
        setInputBuffer((prev) => prev.slice(0, -1));
        return;
      }

      if (input && !key.ctrl && !key.meta) {
        setInputBuffer((prev) => prev + input);
      }
    });

    const currentCellValue =
      rows[selectedRow] && headers.length > 0 ? rows[selectedRow][selectedCol] ?? "" : "";

    const visibleHeaders = headers.slice(colOffset, colOffset + visibleColCount);
    const visibleRows = rows.slice(rowOffset, rowOffset + visibleRowCount);

    return React.createElement(
      Box,
      { flexDirection: "column", padding: 1 },
      React.createElement(
        Box,
        { justifyContent: "space-between", marginBottom: 1 },
        React.createElement(Text, { bold: true }, fileName),
        React.createElement(
          Text,
          null,
          `${rows.length} filas · ${headers.length} columnas`
        )
      ),
      mode === "open"
        ? React.createElement(
            Box,
            { marginBottom: 1 },
            React.createElement(Text, { color: "cyan", bold: true }, "Abrir > "),
            React.createElement(Text, null, inputBuffer),
            React.createElement(Text, { color: "yellow" }, "█")
          )
        : mode === "save"
        ? React.createElement(
            Box,
            { marginBottom: 1 },
            React.createElement(Text, { color: "cyan", bold: true }, "Guardar > "),
            React.createElement(Text, null, inputBuffer),
            React.createElement(Text, { color: "yellow" }, "█")
          )
        : mode === "edit"
        ? React.createElement(
            Box,
            { marginBottom: 1 },
            React.createElement(Text, { color: "green", bold: true }, "Editar > "),
            React.createElement(Text, null, inputBuffer),
            React.createElement(Text, { color: "yellow" }, "█")
          )
        : React.createElement(
            Box,
            { marginBottom: 1 },
            React.createElement(Text, { color: "cyan", bold: true }, "Valor > "),
            React.createElement(Text, null, currentCellValue)
          ),
      statusMessage
        ? React.createElement(
            Box,
            { marginBottom: 1 },
            React.createElement(
              Text,
              { color: isError ? "red" : "green" },
              statusMessage
            )
          )
        : null,
      headers.length > 0
        ? React.createElement(
            Box,
            { marginBottom: 0 },
            React.createElement(
              Box,
              { width: 5 },
              React.createElement(Text, { bold: true, color: "gray" }, "#")
            ),
            visibleHeaders.map((h, idx) => {
              const actualCol = colOffset + idx;
              const isColActive = actualCol === selectedCol;
              return React.createElement(
                Box,
                { key: actualCol, width: 18 },
                React.createElement(
                  Text,
                  {
                    bold: true,
                    color: isColActive ? "yellow" : "white",
                    inverse: isColActive,
                  },
                  ` ${String(h).toUpperCase()} `
                )
              );
            })
          )
        : React.createElement(
            Box,
            { marginY: 1 },
            React.createElement(
              Text,
              { color: "yellow" },
              "No hay datos cargados. Presioná A para abrir un archivo CSV."
            )
          ),
      visibleRows.map((row, rIdx) => {
        const actualRow = rowOffset + rIdx;
        return React.createElement(
          Box,
          { key: actualRow },
          React.createElement(
            Box,
            { width: 5 },
            React.createElement(
              Text,
              { color: actualRow === selectedRow ? "white" : "gray", bold: actualRow === selectedRow },
              String(actualRow + 1)
            )
          ),
          visibleHeaders.map((_, cIdx) => {
            const actualCol = colOffset + cIdx;
            const isSelected = actualRow === selectedRow && actualCol === selectedCol;
            const cellText = String(row[actualCol] ?? "");
            return React.createElement(
              Box,
              { key: actualCol, width: 18 },
              React.createElement(
                Text,
                {
                  backgroundColor: isSelected ? "white" : undefined,
                  color: isSelected ? "black" : undefined,
                  bold: isSelected,
                },
                ` ${cellText} `
              )
            );
          })
        );
      }),
      React.createElement(
        Box,
        { justifyContent: "space-between", marginTop: 1 },
        mode === "view"
          ? React.createElement(
              Text,
              { dimColor: true },
              "A abrir · G guardar · Enter editar · < ascendente · > descendente · Esc salir"
            )
          : React.createElement(Text, { dimColor: true }, "Enter confirmar · Esc cancelar"),
        React.createElement(
          Text,
          { dimColor: true },
          `Fila ${rows.length > 0 ? selectedRow + 1 : 0} · Columna ${headers.length > 0 ? selectedCol + 1 : 0}`
        )
      )
    );
  };
}

async function main() {
  const ink = await import("ink");
  const args = process.argv.slice(2);
  const initialFile = args.find((a) => !a.startsWith("-")) || null;
  const App = createApp(ink);
  ink.render(React.createElement(App, { initialFile }));
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});