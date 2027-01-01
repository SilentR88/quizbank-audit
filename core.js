/* SPDX-License-Identifier: MIT */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QuizBank = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const letters = ['A','B','C','D'];
  const required = ['question','a','b','c','d','correct'];
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
  const tokens = s => new Set(norm(s).match(/[\p{L}\p{N}]+/gu) || []);
  const MAX_CHARS=2_000_000, MAX_SIMILARITY_ROWS=2000;
  // Strict single-line CSV: quotes must enclose a complete field; "" is a literal quote.
  // We intentionally reject embedded newlines rather than emit ambiguous GIFT text.
  function csvLine(text, delimiter) {
    const cells=[]; let value='', state='start';
    for(let i=0;i<text.length;i++) {
      const c=text[i];
      if(state==='quoted') {
        if(c==='"' && text[i+1]==='"'){value+='"';i++;}
        else if(c==='"') state='closed';
        else value+=c;
      } else if(c===delimiter) {
        cells.push(value);value='';state='start';
      } else if(state==='start' && c==='"') {
        state='quoted';
      } else if(state==='closed') {
        if(!/^[ \t]$/.test(c)) return null;
      } else {
        if(c==='"')return null;
        value+=c;state='unquoted';
      }
    }
    if(state==='quoted')return null;
    cells.push(value);return cells;
  }
  function detect(header) {
    if(header.includes('\t'))return {format:'tsv',split:s=>s.split('\t')};
    for(const [delimiter,format] of [[',','csv-comma'],[';','csv-semicolon']]){
      const cells=csvLine(header,delimiter)?.map(s=>s.trim().toLowerCase());
      if(cells && required.every(k=>cells.includes(k)))return {format,split:s=>csvLine(s,delimiter)};
    }
    return {format:'unknown',split:s=>s.split('\t')};
  }
  function similarity(a,b) {
    if(a.size<5||b.size<5||Math.min(a.size,b.size)/Math.max(a.size,b.size)<0.8)return 0;
    let shared=0; for(const t of a)if(b.has(t))shared++;
    return shared/(a.size+b.size-shared);
  }
  function audit(raw) {
    const issues=[], rows=[], stats={A:0,B:0,C:0,D:0};
    const add=(level,line,code,detail='')=>issues.push({level,line,code,detail});
    raw=String(raw).replace(/^\uFEFF/,'');
    if(raw.length>MAX_CHARS){add('error',0,'TOO_LARGE');return {rows,issues,stats,format:'unknown'};}
    const lines=raw.split(/\r\n|\n|\r/);
    const headIndex=lines.findIndex(l=>l.trim());
    if(headIndex<0){add('error',1,'EMPTY');return {rows,issues,stats,format:'unknown'};}
    const {format,split}=detect(lines[headIndex]);
    const header=split(lines[headIndex])?.map(s=>s.trim().toLowerCase())||[];
    if(new Set(header).size!==header.length||required.some(k=>!header.includes(k))){
      add('error',headIndex+1,'HEADER');return {rows,issues,stats,format};
    }
    const seen=new Map(),titles=new Map();
    for(let i=headIndex+1;i<lines.length;i++){
      if(!lines[i].trim())continue;
      const line=i+1,cells=split(lines[i]);
      if(!cells){add('error',line,'CSV_QUOTE');continue;}
      if(cells.length!==header.length){add('error',line,'COLUMNS');continue;}
      const get=k=>(cells[header.indexOf(k)]||'').trim();
      const q=get('question'),title=get('title'),correct=get('correct').toUpperCase();
      const options=letters.map(l=>({letter:l,text:get(l.toLowerCase())})).filter(o=>o.text);
      if(!q)add('error',line,'QUESTION');
      if(options.length<2)add('error',line,'OPTIONS');
      if(!options.some(o=>o.letter===correct))add('error',line,'KEY');
      const keys=options.map(o=>norm(o.text));
      if(new Set(keys).size!==keys.length)add('error',line,'DUP_OPTION');
      if(options.some((o,j)=>o.letter!==letters[j]))add('error',line,'GAP');
      if(options.some(o=>/^%|->/u.test(o.text)))add('error',line,'GIFT_RESERVED');
      if(q&&seen.has(norm(q)))add('warning',line,'DUP_QUESTION',String(seen.get(norm(q))));
      else if(q)seen.set(norm(q),line);
      if(title&&titles.has(norm(title)))add('warning',line,'DUP_TITLE',String(titles.get(norm(title))));
      else if(title)titles.set(norm(title),line);
      if(options.some(o=>o.letter===correct))stats[correct]++;
      rows.push({line,question:q,title,options,correct});
    }
    if(!rows.length)add('error',headIndex+1,'NO_ROWS');
    // Conservative token similarity, skipped for large banks to bound browser work.
    if(rows.length>MAX_SIMILARITY_ROWS)add('warning',0,'SIMILARITY_LIMIT',String(MAX_SIMILARITY_ROWS));
    else {
      const previous=[];const exact=new Set();
      for(const row of rows){
        const q=norm(row.question);if(!q||exact.has(q))continue;
        exact.add(q);const set=tokens(q);let best=0,match=null;
        if(set.size>=5){
          for(const old of previous){const score=similarity(set,old.set);if(score>=0.8&&score>best){best=score;match=old;}}
          if(match)add('warning',row.line,'NEAR_DUPLICATE',String(match.line));
          previous.push({line:row.line,set});
        }
      }
    }
    const eligible=rows.filter(r=>r.options.length===4&&r.options.some(o=>o.letter===r.correct));
    if(eligible.length>=10){
      const counts=letters.map(l=>eligible.filter(r=>r.correct===l).length);
      const n=Math.max(...counts);
      if(n/eligible.length>=0.6)add('warning',0,'BIAS',`${letters[counts.indexOf(n)]}: ${n}/${eligible.length}`);
    }
    return {rows,issues,stats,format};
  }
  function escapeGift(s){return String(s).replace(/[\\~=#{}:]/g,'\\$&');}
  function ensureValid(result) {
    if(!result||!result.rows.length||result.issues.some(i=>i.level==='error'))throw new Error('Resolve errors before exporting.');
  }
  function exportGift(result) {
    ensureValid(result);
    return result.rows.map((r,i)=>`::${escapeGift(r.title||'Q'+(i+1))}::[plain]${escapeGift(r.question)} {\n${r.options.map(o=>`  ${o.letter===r.correct?'=':'~'}${escapeGift(o.text)}`).join('\n')}\n}`).join('\n\n')+'\n';
  }
  function answerKey(result) {
    ensureValid(result);
    return result.rows.map((r,i)=>`${i+1}. ${r.correct} — ${r.options.find(o=>o.letter===r.correct).text}`).join('\n')+'\n';
  }
  // Non-cryptographic, reproducible PRNG for ordering educational worksheets only.
  function randomFrom(seed){
    let h=2166136261;
    for(const c of String(seed)){h=Math.imul(h^c.codePointAt(0),16777619)>>>0;}
    return ()=>{h=(h+0x6D2B79F5)>>>0;let t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  }
  function shuffled(list,random){
    const copy=list.slice();
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  function variant(result,seed='2027',label='A'){
    ensureValid(result);
    const random=randomFrom(String(seed)+'\0'+String(label));
    const groups=new Map(),stats={A:0,B:0,C:0,D:0};
    const rows=shuffled(result.rows,random).map(row=>{
      const n=row.options.length;
      // Use a shuffled cycle per answer count: correct positions differ by at most one.
      if(!groups.has(n))groups.set(n,{order:shuffled(Array.from({length:n},(_,i)=>i),random),next:0});
      const group=groups.get(n),pos=group.order[group.next++%n];
      const correctOption=row.options.find(o=>o.letter===row.correct);
      const wrong=shuffled(row.options.filter(o=>o.letter!==row.correct),random);
      wrong.splice(pos,0,correctOption);
      const options=wrong.map((o,i)=>({letter:letters[i],text:o.text}));
      const correct=letters[pos];stats[correct]++;
      return {...row,options,correct};
    });
    return {rows,issues:[],stats,format:'variant',seed:String(seed),label:String(label)};
  }
  function worksheet(result,heading='Quiz'){
    ensureValid(result);
    return String(heading)+'\n\n'+result.rows.map((r,i)=>`${i+1}. ${r.question}\n${r.options.map(o=>`   ${o.letter}. ${o.text}`).join('\n')}`).join('\n\n')+'\n';
  }
  return {audit,exportGift,answerKey,escapeGift,variant,worksheet};
});
