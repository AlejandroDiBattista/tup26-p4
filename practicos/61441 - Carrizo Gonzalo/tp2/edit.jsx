#!/usr/bin/env -S node --import tsx
// Gonzalo Nicolas Carrizo - 61441
import React,{useState,useEffect} from 'react';
import {render,Box,Text,useInput,useApp} from 'ink';
import {TextInput} from '@inkjs/ui';
import {readFileSync,writeFileSync} from 'node:fs';
function parseCSV(text){
 const lines=text.replace(/^\uFEFF/,'').replace(/(?:\r?\n)+$/,'').split(/\r?\n/);
 if(!lines[0]||text.includes('"')) throw Error('CSV vacío o con comillas');
 const [header,...rows]=lines.map(l=>l.split(','));
 if(rows.some(r=>r.length!==header.length)) throw Error('Cantidad de columnas incorrecta');
 return {header,rows};
}
function Editor(){
 const {exit}=useApp();
 const [data,setData]=useState({header:[],rows:[]});
 const [file,setFile]=useState(''); const [row,setRow]=useState(0); const [col,setCol]=useState(0);
 const [mode,setMode]=useState(process.argv[2]?'':'open'); const [message,setMessage]=useState('');
 function open(name){try{setData(parseCSV(readFileSync(name,'utf8')));setFile(name);setRow(0);setCol(0);setMessage('Archivo abierto');}catch(e){setMessage(e.message);}setMode('');}
 useEffect(()=>{if(process.argv[2])open(process.argv[2]);},[]);
 function submit(value){try{
 if(mode==='open'){open(value);return;}
 if(mode==='save'){if(!data.header.length)throw Error('No hay archivo abierto');writeFileSync(value,[data.header,...data.rows].map(r=>r.join(',')).join('\n'));setFile(value);setMessage('Archivo guardado');}
 if(mode==='edit'){if(/[,"\r\n]/.test(value))throw Error('Valor no permitido');setData(d=>({...d,rows:d.rows.map((r,i)=>i===row?r.map((v,j)=>j===col?value:v):r)}));setMessage('Celda actualizada');}
 }catch(e){setMessage(e.message);}setMode('');}
 useInput((input,key)=>{
 if(key.escape){if(mode)setMode('');else exit();return;}
 if(mode)return;
 if(input.toLowerCase()==='a')setMode('open');else if(input.toLowerCase()==='g')setMode('save');
 else if(key.return&&data.rows.length)setMode('edit');
 else if(key.upArrow)setRow(r=>Math.max(0,r-1));else if(key.downArrow)setRow(r=>Math.max(0,Math.min(data.rows.length-1,r+1)));
 else if(key.leftArrow)setCol(c=>Math.max(0,c-1));else if(key.rightArrow)setCol(c=>Math.max(0,Math.min(data.header.length-1,c+1)));
 else if(['<','>'].includes(input)){const numeric=data.rows.every(r=>r[col]?.trim()&&Number.isFinite(Number(r[col])));setData(d=>({...d,rows:[...d.rows].sort((a,b)=>(input==='<'?1:-1)*(numeric?Number(a[col])-Number(b[col]):a[col].localeCompare(b[col],'es')))}));}
 });
 const visible=Math.max(1,(process.stdout.rows||24)-9), start=Math.max(0,row-visible+1);
 const count=Math.max(1,Math.floor(((process.stdout.columns||80)-7)/15)), first=Math.max(0,col-count+1);
 const indices=data.header.map((_,i)=>i).slice(first,first+count);
 const cell=v=>String(v??'').slice(0,14).padEnd(14);
 return <Box flexDirection="column"><Text bold color="cyan">Editor CSV | {file||'Sin archivo'}</Text><Text>{data.rows.length} filas · {data.header.length} columnas</Text>
 <Box><Text bold>{'#'.padEnd(6)}</Text>{indices.map(i=><Text key={i} bold>{cell(data.header[i])} </Text>)}</Box>
 {data.rows.slice(start,start+visible).map((r,k)=><Box key={start+k}><Text>{String(start+k+1).padEnd(6)}</Text>{indices.map(i=><Text key={i} inverse={row===start+k&&col===i}>{cell(r[i])} </Text>)}</Box>)}
 <Text>Fila {data.rows.length?row+1:0}, columna {col+1}: {data.rows[row]?.[col]??''}</Text><Text color="yellow">{message}</Text>
 {mode?<Box><Text>{mode==='open'?'Abrir archivo: ':mode==='save'?'Guardar como: ':'Nuevo valor: '}</Text><TextInput key={mode} defaultValue={mode==='edit'?data.rows[row]?.[col]:mode==='save'?file:''} onSubmit={submit}/></Box>:<Text dimColor>A Abrir | G Guardar | Enter Editar | &lt; &gt; Ordenar | Esc Salir</Text>}
 </Box>;
}
render(<Editor/>);
