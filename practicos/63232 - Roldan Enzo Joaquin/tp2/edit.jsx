#!/usr/bin/env -S node --import tsx

import React from 'react';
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

function App() {
    const {exit} = useApp();
    const [archivo, setArchivo] = React.useState('');
    const [cabecera, setCabecera] = React.useState([]);
    const [filas, setFilas] = React.useState([]);
    const [filaSeleccionada, setFilaSeleccionada] = React.useState(0);
    const [columnaSeleccionada, setColumnaSeleccionada] = React.useState(0);
    const [inicioFila, setInicioFila] = React.useState(0);
    const [inicioColumna, setInicioColumna] = React.useState(0);
    const [modo, setModo] = React.useState('normal');
    const [mensaje, setMensaje] = React.useState('');

    const filasVisibles = Math.max(5, FILAS - 10);

    const analizarCsv = (texto) => {
        const limpio = texto.replace(/^\uFEFF/, '');
        const lineas = limpio.split(/\r?\n/);
        while (lineas.length > 0 && lineas[lineas.length - 1] === '') lineas.pop();
        if (lineas.length === 0) return {cabecera: [], filas: []};

        const cabeceraLeida = lineas[0].split(',');
        const filasLeidas = lineas.slice(1).map((linea) => linea.split(','));
        for (const fila of filasLeidas) {
            if (fila.length !== cabeceraLeida.length) {
                throw new Error('Todas las filas deben tener la misma cantidad de campos');
            }
        }
        return {cabecera: cabeceraLeida, filas: filasLeidas};
    };

    const aCsv = () => [cabecera, ...filas].map((fila) => fila.join(',')).join('\n') + '\n';

    const abrirArchivo = async (ruta) => {
        const nombre = ruta.trim();
        if (!nombre) {
            setMensaje('Debe indicar el nombre del archivo');
            setModo('normal');
            return;
        }
        try {
            const texto = await readFile(nombre, 'utf8');
            const datos = analizarCsv(texto);
            setArchivo(nombre);
            setCabecera(datos.cabecera);
            setFilas(datos.filas);
            setFilaSeleccionada(0);
            setColumnaSeleccionada(0);
            setInicioFila(0);
            setInicioColumna(0);
            setMensaje('');
            setModo('normal');
        } catch (error) {
            setMensaje(`Error al abrir: ${error.message}`);
            setModo('normal');
        }
    };

    const guardarArchivo = async (ruta) => {
        const nombre = ruta.trim();
        if (!nombre) {
            setMensaje('Debe indicar el nombre del archivo');
            setModo('normal');
            return;
        }
        try {
            await writeFile(nombre, aCsv(), 'utf8');
            setArchivo(nombre);
            setMensaje(`Archivo guardado: ${basename(nombre)}`);
            setModo('normal');
        } catch (error) {
            setMensaje(`Error al guardar: ${error.message}`);
            setModo('normal');
        }
    };

    React.useEffect(() => {
        const argumento = process.argv[2];
        if (argumento) abrirArchivo(argumento);
    }, []);

    React.useEffect(() => {
        if (filas.length === 0) return;
        if (filaSeleccionada < inicioFila) setInicioFila(filaSeleccionada);
        if (filaSeleccionada >= inicioFila + filasVisibles) {
            setInicioFila(filaSeleccionada - filasVisibles + 1);
        }
    }, [filaSeleccionada, inicioFila, filasVisibles, filas.length]);

    React.useEffect(() => {
        if (cabecera.length === 0) return;
        if (columnaSeleccionada < inicioColumna) setInicioColumna(columnaSeleccionada);
        let anchoUsado = anchoNumero + 3;
        for (let columna = inicioColumna; columna <= columnaSeleccionada; columna++) {
            anchoUsado += anchoCelda(columna) + 3;
            if (anchoUsado > COLUMNAS - 2 && columnaSeleccionada >= columna) {
                setInicioColumna(columnaSeleccionada);
                break;
            }
        }
    }, [columnaSeleccionada, inicioColumna, cabecera.length]);

    const ordenar = (direccion) => {
        if (cabecera.length === 0) return;
        const copia = [...filas];
        copia.sort((a, b) => {
            const izquierda = a[columnaSeleccionada] ?? '';
            const derecha = b[columnaSeleccionada] ?? '';
            const valorIzquierdo = Number(izquierda);
            const valorDerecho = Number(derecha);
            let resultado;
            if (izquierda !== '' && derecha !== '' && Number.isFinite(valorIzquierdo) && Number.isFinite(valorDerecho)) {
                resultado = valorIzquierdo - valorDerecho;
            } else {
                resultado = izquierda.localeCompare(derecha, 'es', {sensitivity: 'base', numeric: true});
            }
            return direccion === 'ascendente' ? resultado : -resultado;
        });
        setFilas(copia);
        setFilaSeleccionada(0);
        setInicioFila(0);
        setMensaje(`Ordenado por ${cabecera[columnaSeleccionada]}`);
    };

    useInput((tecla, key) => {
        if (modo === 'abrir' || modo === 'guardar' || modo === 'editar') {
            if (key.escape) setModo('normal');
            return;
        }
        if (key.escape) {
            exit();
            return;
        }
        if (key.left) {
            setColumnaSeleccionada((actual) => Math.max(0, actual - 1));
        } else if (key.right) {
            setColumnaSeleccionada((actual) => Math.min(cabecera.length - 1, actual + 1));
        } else if (key.up) {
            setFilaSeleccionada((actual) => Math.max(0, actual - 1));
        } else if (key.down) {
            setFilaSeleccionada((actual) => Math.min(filas.length - 1, actual + 1));
        } else if (tecla === 'a' || tecla === 'A') {
            setModo('abrir');
            setMensaje('');
        } else if (tecla === 'g' || tecla === 'G') {
            setModo('guardar');
            setMensaje('');
        } else if (key.return && filas.length > 0 && cabecera.length > 0) {
            setModo('editar');
            setMensaje('');
        } else if (tecla === '<' && cabecera.length > 0) {
            ordenar('ascendente');
        } else if (tecla === '>' && cabecera.length > 0) {
            ordenar('descendente');
        }
    });

    const editarCelda = (valor) => {
        if (filas.length === 0) return;
        setFilas((actuales) => actuales.map((fila, indice) =>
            indice === filaSeleccionada
                ? fila.map((campo, columna) => columna === columnaSeleccionada ? valor : campo)
                : fila
        ));
        setModo('normal');
        setMensaje('Celda modificada');
    };

    const anchoCelda = (columna) => {
        const valores = [cabecera[columna] || '', ...filas.map((fila) => fila[columna] || '')];
        const longitud = Math.max(...valores.map((valor) => String(valor).length), 3);
        return Math.min(Math.max(longitud, 8), 18);
    };

    const anchoNumero = String(Math.max(filas.length, 1)).length;
    let columnasVisibles = 0;
    let anchoUsado = anchoNumero + 3;
    for (let i = inicioColumna; i < cabecera.length; i++) {
        const ancho = anchoCelda(i) + 3;
        if (anchoUsado + ancho > COLUMNAS - 2) break;
        columnasVisibles++;
        anchoUsado += ancho;
    }
    const finColumna = Math.min(cabecera.length, inicioColumna + Math.max(1, columnasVisibles));
    const indicesFilas = [];
    for (let i = inicioFila; i < Math.min(filas.length, inicioFila + filasVisibles); i++) indicesFilas.push(i);

    const valorSeleccionado = filas.length > 0 && cabecera.length > 0
        ? filas[filaSeleccionada]?.[columnaSeleccionada] ?? ''
        : '';

    return (
        <Box width={COLUMNAS} height={FILAS} flexDirection="column" paddingX={1} backgroundColor={COLORES.fondo}>
            <Box>
                <Text bold color={COLORES.titulo}>Editor CSV</Text>
                <Text color={COLORES.secundario}>  {archivo ? basename(archivo) : 'Sin archivo'}</Text>
            </Box>
            <Text color={COLORES.secundario}>{filas.length} filas x {cabecera.length} columnas</Text>

            {cabecera.length > 0 && (
                <Box marginTop={1} flexDirection="column">
                    <Box>
                        <Text bold color={COLORES.secundario}>{' '.repeat(anchoNumero)} </Text>
                        {Array.from({length: finColumna - inicioColumna}, (_, desplazamiento) => {
                            const columna = inicioColumna + desplazamiento;
                            const ancho = anchoCelda(columna);
                            return (
                                <Box key={`h-${columna}`} width={ancho + 2} borderStyle="single" borderColor={columna === columnaSeleccionada ? COLORES.acento : COLORES.borde}>
                                    <Text bold color={columna === columnaSeleccionada ? COLORES.acento : COLORES.titulo}>
                                        {String(cabecera[columna]).padEnd(ancho).slice(0, ancho)}
                                    </Text>
                                </Box>
                            );
                        })}
                    </Box>
                    {indicesFilas.map((fila) => (
                        <Box key={`r-${fila}`}>
                            <Text bold color={fila === filaSeleccionada ? COLORES.acento : COLORES.secundario}>
                                {String(fila + 1).padStart(anchoNumero)}{' '}
                            </Text>
                            {Array.from({length: finColumna - inicioColumna}, (_, desplazamiento) => {
                                const columna = inicioColumna + desplazamiento;
                                const ancho = anchoCelda(columna);
                                const seleccionada = fila === filaSeleccionada && columna === columnaSeleccionada;
                                return (
                                    <Box key={`c-${fila}-${columna}`} width={ancho + 2} borderStyle="single" borderColor={seleccionada ? COLORES.acento : COLORES.borde}>
                                        <Text backgroundColor={seleccionada ? COLORES.acento : undefined} color={seleccionada ? COLORES.fondo : COLORES.titulo}>
                                            {String(filas[fila][columna] ?? '').padEnd(ancho).slice(0, ancho)}
                                        </Text>
                                    </Box>
                                );
                            })}
                        </Box>
                    ))}
                </Box>
            )}

            {modo === 'abrir' && (
                <Box marginTop={1}>
                    <Text bold color={COLORES.acento}>Abrir: </Text>
                    <TextInput key="abrir" placeholder="archivo.csv" onSubmit={abrirArchivo} />
                </Box>
            )}
            {modo === 'guardar' && (
                <Box marginTop={1}>
                    <Text bold color={COLORES.acento}>Guardar como: </Text>
                    <TextInput key="guardar" defaultValue={archivo ? basename(archivo) : ''} onSubmit={guardarArchivo} />
                </Box>
            )}
            {modo === 'editar' && (
                <Box marginTop={1}>
                    <Text bold color={COLORES.acento}>Nuevo valor: </Text>
                    <TextInput key={`${filaSeleccionada}-${columnaSeleccionada}`} defaultValue={valorSeleccionado} onSubmit={editarCelda} />
                </Box>
            )}

            {modo === 'normal' && cabecera.length > 0 && (
                <Box marginTop={1} flexDirection="column">
                    <Text color={COLORES.secundario}>Valor: <Text bold color={COLORES.titulo}>{valorSeleccionado}</Text></Text>
                    <Text color={COLORES.secundario}>Posición: fila {filaSeleccionada + 1}, columna {columnaSeleccionada + 1}</Text>
                </Box>
            )}
            {mensaje && (
                <Box marginTop={1}>
                    <Text bold color={mensaje.startsWith('Error') ? '#ff6961' : COLORES.acento}>{mensaje}</Text>
                </Box>
            )}
            {modo === 'normal' && (
                <Box marginTop={1}>
                    <Text color={COLORES.secundario}>
                        <Text bold color={COLORES.acento}>A</Text> abrir  <Text bold color={COLORES.acento}>G</Text> guardar  <Text bold color={COLORES.acento}>Enter</Text> editar  <Text bold color={COLORES.acento}>{'<'}{'>'}</Text> ordenar  <Text bold color={COLORES.acento}>Esc</Text> salir
                    </Text>
                </Box>
            )}
        </Box>
    );
}

const app = render(<App />);
await app.waitUntilExit();
console.clear();