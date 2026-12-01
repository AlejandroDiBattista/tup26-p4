#!/usr/bin/env -S node --import tsx

import React, {useMemo, useState} from 'react';
import {render, Box, Text, useInput, useApp} from 'ink';
import {readFile, writeFile} from 'node:fs/promises';
import {TextInput} from '@inkjs/ui';
import {basename} from 'node:path';

const COLUMNAS = process.stdout.columns || 80;
const FILAS    = process.stdout.rows || 24;

const COLORES = {
    fondo:     '#161310',
    borde:     '#726b61',
    titulo:    '#ede7db',
    secundario:'#ada79e',
    acento:    '#edbb64',
};

const ANCHO_MAXIMO_COLUMNA = 30;
const SEPARACION = 2;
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

function App({datosIniciales}) {
    const {exit} = useApp();

    const [archivo] = useState(datosIniciales.ruta);
    const [cabecera] = useState(datosIniciales.cabecera);
    const [filas] = useState(datosIniciales.filas);
    
    const numericas = useMemo(() => detectarColumnasNumericas(cabecera, filas), [cabecera, filas]);
    const anchos = useMemo(() => calcularAnchos(cabecera, filas, numericas), [cabecera, filas, numericas]);
    const anchoNumeracion = String(Math.max(filas.length, 1)).length;
    
    const columnasVisibles = cabecera.map((_, columna) => columna);
    const filasVisibles = filas.slice(0, FILAS_VISIBLES);

    useInput((entrada, key) => {
        if (key.escape) {
            exit();
        }
    })

    const atajosTabla = [
        ['Esc', 'salir']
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

            <Box flexDirection="column" flexGrow={1} marginTop={1}>
                <Box>
                    <Box width={anchoNumeracion + SEPARACION}>
                        <Text bold color={COLORES.secundario}>{'#'.padStart(anchoNumeracion)}</Text>
                    </Box>

                    {columnasVisibles.map((columna) => (
                        <Box key={columna} width={anchos[columna]}>
                            <Text bold color={COLORES.secundario}>
                                {alinear(cabecera[columna].toUpperCase(), anchos[columna] - SEPARACION, numericas[columna])}
                            </Text>
                        </Box>
                    ))}
                </Box>
            </Box>

            {filasVisibles.map((fila, indiceFila) =>(
                <Box key={indiceFila}>
                    <Box width={anchoNumeracion + SEPARACION}>
                        <Text color={COLORES.secundario}>{String(indiceFila + 1).padStart(anchoNumeracion)}</Text>
                    </Box>  
                    {columnasVisibles.map((columna) => (
                            <Box key={columna} width={anchos[columna]}>
                                <Text color={COLORES.titulo}>
                                    {alinear(formatearValor(fila[columna], numericas[columna]), anchos[columna] - SEPARACION, numericas[columna])}
                                </Text>
                            </Box>
                    ))}
                </Box>
            ))}

            <Box justifyContent="space-between">
                <Atajos lista={atajosTabla} />
            </Box>

        </Box>    
    );

}

const rutaArgumento = process.argv[2];

if (!rutaArgumento) {
    console.error('Uso: edit <archivo.csv>');
    process.exit(1);
}

let datosIniciales;
try {
    datosIniciales = await cargarCsv(rutaArgumento);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}

const app = render(<App datosIniciales={datosIniciales}/>);
await app.waitUntilExit();
console.clear();
