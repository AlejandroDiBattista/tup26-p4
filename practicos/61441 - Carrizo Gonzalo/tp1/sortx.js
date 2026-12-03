#!/usr/bin/env node
// Gonzalo Nicolas Carrizo - 61441
import {readFileSync, writeFileSync} from 'node:fs';
function parseArgs(args) {
  const config = {delimiter:',', noHeader:false, sortFields:[]};
  const files=[];
  for(let i=0;i<args.length;i++) {
    const arg=args[i];
    if(['-h','--help'].includes(arg)) return {help:true};
    if(['-nh','--no-header'].includes(arg)) config.noHeader=true;
    else if(['-b','--by','-d','--delimiter'].includes(arg)) {
      const value=args[++i];
      if(!value || value.startsWith('-')) throw Error('Falta valor para '+arg);
      if(['-d','--delimiter'].includes(arg)) config.delimiter=value==='\\t'?'\t':value;
      else {
        const [name,type='alpha',order='asc',...extra]=value.split(':');
        if(!name || !['alpha','num'].includes(type)||!['asc','desc'].includes(order)||extra.length) throw Error('Criterio inválido: '+value);
        config.sortFields.push({name,numeric:type==='num',descending:order==='desc'});
      }
    } else if(arg.startsWith('-')) throw Error('Opción desconocida: '+arg);
    else files.push(arg);
  }
  if(files.length!==2) throw Error('Se requieren origen y destino');
  if(!config.sortFields.length) throw Error('Falta criterio --by');
  if(config.delimiter.length!==1 || /[\r\n"]/.test(config.delimiter)) throw Error('Delimitador inválido');
  [config.inputFile,config.outputFile]=files; return config;
}
function readInput(c){return readFileSync(c.inputFile,'utf8');}
function parseDelimited(text,c){
  text=text.replace(/^\uFEFF/,'').replace(/(?:\r?\n)+$/,'');
  if(!text || text.includes('"')) throw Error('Entrada vacía o con comillas');
  const rows=text.split(/\r?\n/).map(line=>line.split(c.delimiter));
  const width=rows[0].length;
  if(rows.some(row=>row.length!==width)) throw Error('Filas con distinta cantidad de campos');
  return {header:c.noHeader?null:rows.shift(),rows,width};
}
function sortRows(data,c){
  const criteria=c.sortFields.map(f=>{
    const index=c.noHeader?(/^\d+$/.test(f.name)?Number(f.name):-1):data.header.indexOf(f.name);
    if(index<0||index>=data.width) throw Error('Campo inexistente: '+f.name);
    if(f.numeric && data.rows.some(r=>!r[index].trim()||!Number.isFinite(Number(r[index])))) throw Error('Valor no numérico en '+f.name);
    return {...f,index};
  });
  data.rows.sort((a,b)=>{
    for(const f of criteria){const x=a[f.index],y=b[f.index];const diff=f.numeric?Number(x)-Number(y):x.localeCompare(y,'es',{sensitivity:'base'});if(diff) return f.descending?-diff:diff;}
    return 0;
  });return data;
}
function serialize(data,c){return (data.header?[data.header,...data.rows]:data.rows).map(r=>r.join(c.delimiter)).join('\n');}
function writeOutput(text,c){writeFileSync(c.outputFile,text,'utf8');}
try{const c=parseArgs(process.argv.slice(2));if(c.help) console.log('sortx origen destino -b campo[:alpha|num[:asc|desc]] [-d delimitador] [-nh]');else writeOutput(serialize(sortRows(parseDelimited(readInput(c),c),c),c),c);}catch(e){console.error('Error: '+e.message);process.exitCode=1;}
