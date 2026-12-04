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

import fs from 'node:fs';
function fail(message) { throw new Error(message); }
function parseArgs(args) {
  if (args.includes('-h') || args.includes('--help')) return { help:true };
  const paths=[], sortFields=[];
  let delimiter=',', noHeader=false;
  for(let i=0;i<args.length;i++) {
    const opt=args[i];
    if(opt==='-nh'||opt==='--no-header') noHeader=true;
    else if(['-d','--delimiter','-b','--by'].includes(opt)) {
      const value=args[++i];
      if(!value || value.startsWith('--') || ['-b','-d','-nh'].includes(value)) fail('Falta valor para '+opt);
      if(opt==='-d'||opt==='--delimiter') {
        delimiter=value==='\\t'?'\t':value;
        if([...delimiter].length!==1 || /[\r\n"]/.test(delimiter)) fail('Delimitador inválido');
      } else {
        const [name,type='alpha',order='asc',...rest]=value.split(':');
        if(!name||rest.length||!['alpha','num'].includes(type)||!['asc','desc'].includes(order)) fail('Criterio inválido: '+value);
        sortFields.push({name,numeric:type==='num',descending:order==='desc'});
      }
    } else if(opt.startsWith('-')) fail('Opción desconocida: '+opt);
    else paths.push(opt);
  }
  if(paths.length!==2) fail('Indique un archivo de origen y uno de destino');
  if(!sortFields.length) fail('Indique al menos un criterio --by');
  return {inputFile:paths[0],outputFile:paths[1],delimiter,noHeader,sortFields};
}
const readInput=path=>fs.readFileSync(path,'utf8');
function parseDelimited(text,config) {
  if(text.includes('"')) fail('No se admiten comillas dobles');
  const rows=text.replace(/^\uFEFF/,'').replace(/\r?\n$/,'').split(/\r?\n/).map(line=>line.split(config.delimiter));
  if(!text.length) fail('Archivo vacío');
  rows.forEach((row,i)=>{if(row.length!==rows[0].length) fail('Cantidad de columnas distinta en fila '+(i+1));});
  return rows;
}
function sortRows(rows,{sortFields,noHeader}) {
  const data=noHeader?rows:rows.slice(1);
  const keys=sortFields.map(field=>{
    const col=noHeader?(/^\d+$/.test(field.name)?Number(field.name):-1):rows[0].indexOf(field.name);
    if(col<0||col>=rows[0].length) fail('Columna inexistente: '+field.name);
    if(field.numeric && data.some(row=>!row[col].trim()||!Number.isFinite(Number(row[col])))) fail('Valor no numérico en '+field.name);
    return {...field,col};
  });
  data.sort((a,b)=>{
    for(const {col,numeric,descending} of keys) {
      const cmp=numeric?Number(a[col])-Number(b[col]):a[col].localeCompare(b[col],'es');
      if(cmp) return descending?-cmp:cmp;
    }
    return 0;
  });
  return noHeader?data:[rows[0],...data];
}
const serialize=(rows,delimiter)=>rows.map(row=>row.join(delimiter)).join('\n')+'\n';
const writeOutput=(path,text)=>fs.writeFileSync(path,text);
try {
  const config=parseArgs(process.argv.slice(2));
  if(config.help) console.log(HELP);
  else {
    const rows=parseDelimited(readInput(config.inputFile),config);
    writeOutput(config.outputFile,serialize(sortRows(rows,config),config.delimiter));
  }
} catch(error) { console.error(error.message); process.exitCode=1; }
