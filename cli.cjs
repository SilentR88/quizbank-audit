#!/usr/bin/env node
/* SPDX-License-Identifier: MIT */
'use strict';
const fs=require('node:fs');const {audit,exportGift}=require('./core.js');
const args=process.argv.slice(2);
if(!args.length||args.includes('--help')) {console.log('Usage: node cli.cjs input.gift|input.txt|input.csv|input.tsv [--format auto|gift|table] [--gift output.txt] [--strict]\nJSON audit to stdout; exit 1 for errors (or warnings with --strict), 2 for usage/I/O errors.');process.exit(args.length?0:2);}
const file=args.shift();let target,strict=false,mode='auto';
while(args.length){const a=args.shift();if(a==='--strict')strict=true;else if(a==='--format'&&['auto','gift','table'].includes(args[0]))mode=args.shift();else if(a==='--gift'&&args.length&&!args[0].startsWith('--')&&!target)target=args.shift();else{console.error('Unknown/incomplete option: '+a);process.exit(2);}}
try{
 const raw=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(file));const result=audit(raw,mode);
 console.log(JSON.stringify(result,null,2));
 const errors=result.issues.some(i=>i.level==='error');
 const failed=errors||(strict&&result.issues.length>0);
 if(target&&!failed)fs.writeFileSync(target,exportGift(result),{encoding:'utf8',flag:'wx'});
 process.exitCode=failed?1:0;
}catch(e){console.error(e.message);process.exitCode=2;}
