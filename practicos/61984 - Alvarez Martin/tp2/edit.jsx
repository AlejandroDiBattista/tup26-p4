#!/usr/bin/env -S node --import tsx
import React,{useState} from 'react';
import {render,Box,Text,useInput,useApp,useStdout} from 'ink';
import fs from 'node:fs';

function load(path) {
  const text=fs.readFileSync(path,'utf8').replace(/^\uFEFF/,'').replace(/\r?\n$/,'');
  if(!text||text.includes('"')) throw Error('CSV vacío o con comillas');
  const rows=text.split(/\r?\n/).map(line=>line.split(','));
  if(rows.some(row=>row.length!==rows[0].length)) throw Error('Las filas tienen distinta cantidad de campos');
  return rows;
}
function Editor({initial}) {
  const {exit}=useApp(), {stdout}=useStdout();
  const [rows,setRows]=useState(initial.rows),[file,setFile]=useState(initial.file);
  const [mode,setMode]=useState(initial.rows.length?'tabla':'abrir'),[value,setValue]=useState('');
  const [msg,message]=useState(initial.error),[r,row]=useState(1),[c,col]=useState(0);
  const cols=rows[0]?.length||0, n=Math.max(0,rows.length-1);
  function prompt(action,text=''){setMode(action);setValue(text);message('');}
  function accept(){
    if(mode==='abrir'){const next=load(value);setRows(next);setFile(value);row(1);col(0);}
    if(mode==='guardar'){fs.writeFileSync(value,rows.map(x=>x.join(',')).join('\n')+'\n');setFile(value);message('Archivo guardado');}
    if(mode==='editar'){
      if(/[,"\r\n]/.test(value)) throw Error('La celda no admite comas, comillas ni saltos de línea');
      setRows(rows.map((line,i)=>i===r?line.map((x,j)=>j===c?value:x):line));
    }
    setMode('tabla');
  }
  useInput((input,key)=>{
    if(key.escape){if(mode==='tabla'||!rows.length) exit();else setMode('tabla');return;}
    if(mode!=='tabla'){
      try{
        if(key.return) accept();
        else if(key.backspace||key.delete)setValue(v=>v.slice(0,-1));
        else if(key.ctrl&&input==='u')setValue('');
        else if(!key.ctrl&&!key.meta&&input)setValue(v=>v+input);
      }catch(e){message(e.message);}
      return;
    }
    if(key.upArrow)row(Math.max(1,r-1));
    if(key.downArrow)row(Math.min(Math.max(1,n),r+1));
    if(key.leftArrow)col(Math.max(0,c-1));
    if(key.rightArrow)col(Math.min(cols-1,c+1));
    if(input.toLowerCase()==='a')prompt('abrir');
    if(input.toLowerCase()==='g')prompt('guardar',file);
    if(key.return&&n)prompt('editar',rows[r][c]);
    if(input==='<'||input==='>'){
      const sorted=rows.slice(1).sort((a,b)=>a[c].localeCompare(b[c],'es',{numeric:true})*(input==='<'?1:-1));
      setRows([rows[0],...sorted]);
    }
  });
  const width=Math.min(18,Math.max(5,(stdout.columns||80)-8));
  const visible=Math.max(1,Math.floor(((stdout.columns||80)-6)/width));
  const left=Math.max(0,c-visible+1), height=Math.max(1,(stdout.rows||24)-9), top=Math.max(1,r-height+1);
  function line(i){return <Box key={i}><Text color="gray">{String(i||'#').padEnd(5)}</Text>{rows[i].slice(left,left+visible).map((v,j)=><Box width={width} key={j}><Text wrap="truncate-end" bold={!i} inverse={i===r&&left+j===c}>{v||' '}</Text></Box>)}</Box>;}
  return <Box flexDirection="column"><Text bold color="cyan">Editor CSV · {file} · {n} filas × {cols} columnas</Text>
    {rows.length>0&&line(0)}{rows.slice(top,top+height).map((_,j)=>line(top+j))}
    {n>0&&<Text>Fila {r} · Columna {c+1} · {rows[r][c]}</Text>}
    <Text color="cyan">Flechas: mover · Enter: editar · A: abrir · G: guardar · &lt; &gt;: ordenar · Esc: salir</Text>
    {mode!=='tabla'&&<Text>{mode==='editar'?'Valor':mode==='abrir'?'Abrir archivo':'Guardar como'}: {value}▏ (Enter acepta, Ctrl+U limpia, Esc cancela)</Text>}
    <Text color="yellow">{msg}</Text></Box>;
}
const file=process.argv[2]||'';
let initial={rows:[],file,error:''};
try{if(file)initial.rows=load(file);}catch(e){initial.error=e.message;}
render(<Editor initial={initial}/>);
