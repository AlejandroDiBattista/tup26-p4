#!/usr/bin/env -S node --import tsx

import React, {useMemo, useState} from 'react';
import {render, Box, Text, useInput, useApp} from 'ink';
import {readFile, writeFile} from 'node:fs/promises';
import {TextInput} from '@inkjs/ui';
import {basename} from 'node:path';

const COLUMNAS = process.stdout.columns || 80;
const FILAS    = process.stdout.rows || 24;

const COLORES = {
    fondo:          '#161310',
    borde:          '#726b61',
    titulo:         '#ede7db',
    secundario:     '#ada79e',
    acento:         '#edbb64',
    error:          '#e5484d',
    resaltado:      '#000000',
    seleccionFondo: '#e5e5e5',
    seleccionTexto: '#6b6b6b',
};

const ANCHO_MAXIMO_COLUMNA = 30;
const SEPARACION = 10;
const SEPARACION_NUMERACION = 2;

const LINEAS_FIJAS = 9;
const FILAS_VISIBLES = Math.max(1, FILAS - LINEAS_FIJAS);

function parsearCsv(texto) {
    const lineas = texto
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((linea) => linea.trim() !== '');

    if (lineas.length === 0) {
        throw new Error('El archivo está vacío');
    }

    const [cabecera, ...filas] = lineas.map((linea) => linea.split(','));

    filas.forEach((fila, indice) => {
        if (fila.length !== cabecera.length) {
            throw new Error(`La fila ${indice + 1} tiene ${fila.length} campos y se esperaban ${cabecera.length}`);
        }
    });

    return {cabecera, filas};
}

async function cargarCsv(ruta) {
    let texto;
    try {
        texto = await readFile(ruta, 'utf8');
    } catch (error) {
        const motivo = error.code === 'ENOENT' ? 'el archivo no existe' : error.message;
        throw new Error(`No se pudo abrir "${ruta}": ${motivo}`);
    }
    const {cabecera, filas} = parsearCsv(texto);
    return {ruta, cabecera, filas};
}

function esNumero(valor) {
    return valor.trim() !== '' && !Number.isNaN(Number(valor));
}

function formatearValor(valor, columnaNumerica) {
    if (columnaNumerica && Number.isInteger(Number(valor))) {
        return Number(valor).toLocaleString('es-AR');
    }
    return valor;
}

function detectarColumnasNumericas(cabecera, filas) {
    return cabecera.map((_, columna) =>
        filas.length > 0 && filas.every((fila) => esNumero(fila[columna]))
    );
}

function calcularAnchos(cabecera, filas, numericas) {
    return cabecera.map((titulo, columna) => {
        let mayor = titulo.length;
        for (const fila of filas) {
            const largo = formatearValor(fila[columna], numericas[columna]).length;
            if (largo > mayor) mayor = largo;
        }
        return Math.min(mayor, ANCHO_MAXIMO_COLUMNA) + SEPARACION;
    });
}

function recortar(texto, ancho) {
    return texto.length > ancho ? texto.slice(0, ancho - 1) + '…' : texto;
}

function alinear(texto, ancho, alDerecha) {
    const recortado = recortar(texto, ancho);
    return alDerecha ? recortado.padStart(ancho) : recortado.padEnd(ancho);
}

function Atajos({lista}) {
    return (
        <Text color={COLORES.secundario}>
            {lista.map(([tecla, descripcion], indice) => (
                <Text key={tecla}>
                    {indice > 0 ? ' · ' : ''}
                    <Text bold color={COLORES.acento}>{tecla}</Text> {descripcion}
                </Text>
            ))}
        </Text>
    );
}

function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(valor, maximo));
}

function ajustarInicioFila(inicio, seleccion, visibles) {
    if (seleccion < inicio) return seleccion;
    if (seleccion >= inicio + visibles) return seleccion - visibles + 1;
    return inicio;
}

function calcularFinColumnas(anchos, inicio, disponible) {
    let fin = inicio;
    let usado = 0;
    while (fin < anchos.length && (fin === inicio || usado + anchos[fin] <= disponible)) {
        usado += anchos[fin];
        fin++;
    }
    return fin;
}

function ajustarInicioColumna(inicio, seleccion, anchos, disponible) {
    if (seleccion < inicio) return seleccion;
    while (calcularFinColumnas(anchos, inicio, disponible) <= seleccion) {
        inicio++;
    }
    return inicio;
}

function ordenarFilas(filas, columna, ascendente) {
    const numerica = filas.every((fila) => esNumero(fila[columna]));

    const comparar = (a, b) => numerica
        ? Number(a[columna]) - Number(b[columna])
        : a[columna].localeCompare(b[columna], 'es', {sensitivity: 'base'});

    return [...filas].sort((a, b) => ascendente ? comparar(a, b) : comparar(b, a));
}

async function guardarCsv(ruta, cabecera, filas) {
    const texto = [cabecera, ...filas].map((fila) => fila.join(',')).join('\n') + '\n';
    try {
        await writeFile(ruta, texto, 'utf8');
    } catch (error) {
        throw new Error(`No se pudo guardar "${ruta}": ${error.message}`);
    }
}

const ETIQUETAS_MODO = {
    abrir:   'Abrir',
    guardar: 'Guardar',
    editar:  'Editar',
};

function App({datosIniciales, mensajeInicial}) {
    const {exit} = useApp();

    const [archivo, setArchivo] = useState(datosIniciales?.ruta ?? '');
    const [cabecera, setCabecera] = useState(datosIniciales?.cabecera ?? []);
    const [filas, setFilas] = useState(datosIniciales?.filas ?? []);

    const [filaSeleccionada, setFilaSeleccionada] = useState(0);
    const [columnaSeleccionada, setColumnaSeleccionada] = useState(0);
    const [inicioFila, setInicioFila] = useState(0);
    const [inicioColumna, setInicioColumna] = useState(0);

    const [modo, setModo] = useState(datosIniciales ? 'tabla' : 'abrir');
    const [mensaje, setMensaje] = useState(mensajeInicial ?? null);

    const hayDatos = cabecera.length > 0;

    const numericas = useMemo(() => detectarColumnasNumericas(cabecera, filas), [cabecera, filas]);
    const anchos = useMemo(() => calcularAnchos(cabecera, filas, numericas), [cabecera, filas, numericas]);
    const anchoNumeracion = String(Math.max(filas.length, 1)).length;
    const anchoDisponible = Math.max(1, COLUMNAS - 4 - (anchoNumeracion + SEPARACION_NUMERACION));

    const inicioFilaAjustado = ajustarInicioFila(inicioFila, filaSeleccionada, FILAS_VISIBLES);
    if (inicioFilaAjustado !== inicioFila) setInicioFila(inicioFilaAjustado);

    const inicioColumnaAjustado = ajustarInicioColumna(inicioColumna, columnaSeleccionada, anchos, anchoDisponible);
    if (inicioColumnaAjustado !== inicioColumna) setInicioColumna(inicioColumnaAjustado);

    const finColumna = calcularFinColumnas(anchos, inicioColumnaAjustado, anchoDisponible);
    const columnasVisibles = [];
    for (let columna = inicioColumnaAjustado; columna < finColumna; columna++) {
        columnasVisibles.push(columna);
    }
    const filasVisibles = filas.slice(inicioFilaAjustado, inicioFilaAjustado + FILAS_VISIBLES);

    const valorSeleccionado = filas[filaSeleccionada]?.[columnaSeleccionada] ?? '';

    function moverSeleccion(deltaFila, deltaColumna) {
        setFilaSeleccionada(limitar(filaSeleccionada + deltaFila, 0, filas.length - 1));
        setColumnaSeleccionada(limitar(columnaSeleccionada + deltaColumna, 0, cabecera.length - 1));
    }

    function ordenar(ascendente) {
        if (filas.length === 0) return;
        setFilas(ordenarFilas(filas, columnaSeleccionada, ascendente));
    }

    async function abrirArchivo(nombre) {
        const ruta = nombre.trim();
        if (ruta === '') {
            setMensaje({texto: 'Ingresá el nombre del archivo', error: true});
            return;
        }
        try {
            const datos = await cargarCsv(ruta);
            setArchivo(datos.ruta);
            setCabecera(datos.cabecera);
            setFilas(datos.filas);
            setFilaSeleccionada(0);
            setColumnaSeleccionada(0);
            setInicioFila(0);
            setInicioColumna(0);
            setMensaje(null);
            setModo('tabla');
        } catch (error) {
            setMensaje({texto: error.message, error: true});
        }
    }

    async function guardarArchivo(nombre) {
        const ruta = nombre.trim();
        if (ruta === '') {
            setMensaje({texto: 'Ingresá el nombre del archivo', error: true});
            return;
        }
        try {
            await guardarCsv(ruta, cabecera, filas);
            setArchivo(ruta);
            setMensaje({texto: `Guardado en ${basename(ruta)}`, error: false});
            setModo('tabla');
        } catch (error) {
            setMensaje({texto: error.message, error: true});
        }
    }

    function confirmarEdicion(valor) {
        if (valor.includes(',')) {
            setMensaje({texto: 'El valor no puede contener comas', error: true});
            return;
        }
        setFilas(filas.map((fila, indiceFila) =>
            indiceFila === filaSeleccionada
                ? fila.map((celda, indiceColumna) => indiceColumna === columnaSeleccionada ? valor : celda)
                : fila
        ));
        setMensaje(null);
        setModo('tabla');
    }

    function cancelar() {
        if (modo === 'abrir' && !hayDatos) {
            exit();
            return;
        }
        setMensaje(null);
        setModo('tabla');
    }

    useInput((entrada, tecla) => {
        if (modo !== 'tabla') {
            if (tecla.escape) cancelar();
            return;
        }

        setMensaje(null);

        if (tecla.escape) {
            exit();
        } else if (tecla.upArrow) {
            moverSeleccion(-1, 0);
        } else if (tecla.downArrow) {
            moverSeleccion(1, 0);
        } else if (tecla.leftArrow) {
            moverSeleccion(0, -1);
        } else if (tecla.rightArrow) {
            moverSeleccion(0, 1);
        } else if (tecla.pageUp) {
            moverSeleccion(-FILAS_VISIBLES, 0);
        } else if (tecla.pageDown) {
            moverSeleccion(FILAS_VISIBLES, 0);
        } else if (entrada === '<') {
            ordenar(true);
        } else if (entrada === '>') {
            ordenar(false);
        } else if (entrada.toLowerCase() === 'a') {
            setModo('abrir');
        } else if (entrada.toLowerCase() === 'g' && hayDatos) {
            setModo('guardar');
        } else if (tecla.return && filas.length > 0) {
            setModo('editar');
        }
    });

    const accionesPrompt = {abrir: abrirArchivo, guardar: guardarArchivo, editar: confirmarEdicion};
    const valoresPrompt  = {abrir: '', guardar: archivo, editar: valorSeleccionado};
    const atajosPrompt   = {
        abrir:   [['Enter', 'abrir'],   ['Esc', 'cancelar']],
        guardar: [['Enter', 'guardar'], ['Esc', 'cancelar']],
        editar:  [['Enter', 'aceptar'], ['Esc', 'cancelar']],
    };

    const atajosTabla = [
        ['A', 'abrir'], ['G', 'guardar'], ['Enter', 'editar'],
        ['<', 'ascendente'], ['>', 'descendente'], ['Esc', 'salir'],
    ];

    return (
        <Box
            width={COLUMNAS}
            height={FILAS}
            flexDirection="column"
            borderStyle="round"
            borderColor={COLORES.borde}
            backgroundColor={COLORES.fondo}
            paddingX={1}
        >
            <Box justifyContent="space-between">
                <Text bold color={COLORES.titulo}>{archivo ? basename(archivo) : 'Sin archivo'}</Text>
                <Text color={COLORES.secundario}>{filas.length} filas · {cabecera.length} columnas</Text>
            </Box>

            <Box marginTop={1} justifyContent="space-between">
                {modo === 'tabla' ? (
                    <Text color={COLORES.secundario}>
                        Valor › <Text color={COLORES.titulo}>{valorSeleccionado}</Text>
                    </Text>
                ) : (
                    <Box flexGrow={1}>
                        <Text bold color={COLORES.acento}>{ETIQUETAS_MODO[modo]} › </Text>
                        <TextInput
                            key={modo}
                            defaultValue={valoresPrompt[modo]}
                            onSubmit={accionesPrompt[modo]}
                        />
                    </Box>
                )}
                {mensaje && (
                    <Box flexShrink={0} marginLeft={2}>
                        <Text color={mensaje.error ? COLORES.error : COLORES.acento}>{mensaje.texto}</Text>
                    </Box>
                )}
            </Box>

            <Box flexDirection="column" flexGrow={1} marginTop={1}>
                <Box>
                    <Box width={anchoNumeracion + SEPARACION_NUMERACION}>
                        <Text bold color={COLORES.secundario}>{'#'.padStart(anchoNumeracion)}</Text>
                    </Box>
                    {columnasVisibles.map((columna) => {
                        const seleccionada = columna === columnaSeleccionada;
                        return (
                            <Box key={columna} width={anchos[columna]}>
                                <Text
                                    bold
                                    color={seleccionada ? COLORES.acento : COLORES.secundario}
                                    backgroundColor={seleccionada ? COLORES.resaltado : undefined}
                                >
                                    {alinear(cabecera[columna].toUpperCase(), anchos[columna] - SEPARACION, numericas[columna])}
                                </Text>
                            </Box>
                        );
                    })}
                </Box>

                {filasVisibles.map((fila, desplazamiento) => {
                    const indiceFila = inicioFilaAjustado + desplazamiento;
                    const filaActual = indiceFila === filaSeleccionada;
                    return (
                        <Box key={indiceFila}>
                            <Box width={anchoNumeracion + SEPARACION_NUMERACION}>
                                <Text
                                    bold={filaActual}
                                    color={filaActual ? COLORES.acento : COLORES.titulo}
                                    backgroundColor={filaActual ? COLORES.resaltado : undefined}
                                >
                                    {String(indiceFila + 1).padStart(anchoNumeracion)}
                                </Text>
                            </Box>
                            {columnasVisibles.map((columna) => {
                                const celdaActual = filaActual && columna === columnaSeleccionada;
                                const texto = alinear(
                                    formatearValor(fila[columna], numericas[columna]),
                                    anchos[columna] - SEPARACION,
                                    numericas[columna],
                                );
                                return (
                                    <Box key={columna} width={anchos[columna]}>
                                        <Text
                                            bold={celdaActual}
                                            color={celdaActual ? COLORES.seleccionTexto : COLORES.titulo}
                                            backgroundColor={celdaActual ? COLORES.seleccionFondo : undefined}
                                        >
                                            {texto}
                                        </Text>
                                    </Box>
                                );
                            })}
                        </Box>
                    );
                })}
            </Box>

            <Box justifyContent="space-between">
                <Atajos lista={modo === 'tabla' ? atajosTabla : atajosPrompt[modo]} />
                <Text color={COLORES.secundario}>
                    Fila {hayDatos ? filaSeleccionada + 1 : 0} · Columna {hayDatos ? columnaSeleccionada + 1 : 0}
                </Text>
            </Box>
        </Box>
    );
}

const rutaArgumento = process.argv[2];
let datosIniciales = null;
let mensajeInicial = null;

if (rutaArgumento) {
    try {
        datosIniciales = await cargarCsv(rutaArgumento);
    } catch (error) {
        mensajeInicial = {texto: error.message, error: true};
    }
}

const app = render(<App datosIniciales={datosIniciales} mensajeInicial={mensajeInicial} />);
await app.waitUntilExit();
console.clear();