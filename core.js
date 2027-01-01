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
  // TSV intentionally uses one record per line; quoted/multiline TSV is not supported.
  function audit(raw) {
    const issues = [], rows = [];
    const add = (level,line,code,detail='') => issues.push({level,line,code,detail});
    const lines = String(raw).replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);
    const headIndex = lines.findIndex(l=>l.trim());
    const stats = {A:0,B:0,C:0,D:0};
    if (headIndex < 0) { add('error',1,'EMPTY'); return {rows,issues,stats}; }
    const header = lines[headIndex].split('\t').map(s=>s.trim().toLowerCase());
    if (new Set(header).size !== header.length || required.some(k=>!header.includes(k))) {
      add('error',headIndex+1,'HEADER'); return {rows,issues,stats};
    }
    const seen = new Map(), titles = new Map();
    for (let i=headIndex+1; i<lines.length; i++) {
      if (!lines[i].trim()) continue;
      const line=i+1, cells=lines[i].split('\t');
      if(cells.length!==header.length){add('error',line,'COLUMNS');continue;}
      const get = k => (cells[header.indexOf(k)] || '').trim();
      const q = get('question'), title=get('title'), correct=get('correct').toUpperCase();
      const options=letters.map(l=>({letter:l,text:get(l.toLowerCase())})).filter(o=>o.text);
      if(!q) add('error',line,'QUESTION');
      if(options.length<2) add('error',line,'OPTIONS');
      if(!options.some(o=>o.letter===correct)) add('error',line,'KEY');
      const keys=options.map(o=>norm(o.text));
      if(new Set(keys).size!==keys.length) add('error',line,'DUP_OPTION');
      if(options.some((o,j)=>o.letter!==letters[j])) add('error',line,'GAP');
      if(options.some(o=>/^%|->/u.test(o.text))) add('error',line,'GIFT_RESERVED');
      if(q && seen.has(norm(q))) add('warning',line,'DUP_QUESTION',String(seen.get(norm(q))));
      else if(q) seen.set(norm(q),line);
      if(title && titles.has(norm(title))) add('warning',line,'DUP_TITLE',String(titles.get(norm(title))));
      else if(title) titles.set(norm(title),line);
      if(options.some(o=>o.letter===correct)) stats[correct]++;
      rows.push({line,question:q,title,options,correct});
    }
    if(!rows.length) add('error',headIndex+1,'NO_ROWS');
    const total = Object.values(stats).reduce((a,b)=>a+b,0);
    if(total>=10) {
      const eligible = rows.filter(r=>r.options.length===4 && letters.includes(r.correct));
      if(eligible.length>=10) {
        const counts = letters.map(l=>eligible.filter(r=>r.correct===l).length);
        const n=Math.max(...counts);
        if(n/eligible.length>=0.6) add('warning',0,'BIAS',`${letters[counts.indexOf(n)]}: ${n}/${eligible.length}`);
      }
    }
    return {rows,issues,stats};
  }
  function escapeGift(s){return String(s).replace(/[\\~=#{}:]/g,'\\$&');}
  function exportGift(result) {
    if(result.issues.some(i=>i.level==='error')) throw new Error('Resolve errors before exporting.');
    return result.rows.map((r,i)=>`::${escapeGift(r.title || 'Q'+(i+1))}::[plain]${escapeGift(r.question)} {\n${r.options.map(o=>`  ${o.letter===r.correct?'=':'~'}${escapeGift(o.text)}`).join('\n')}\n}`).join('\n\n')+'\n';
  }
  function answerKey(result) {
    if(result.issues.some(i=>i.level==='error')) throw new Error('Resolve errors before exporting.');
    return result.rows.map((r,i)=>`${i+1}. ${r.correct} — ${r.options.find(o=>o.letter===r.correct).text}`).join('\n')+'\n';
  }
  return {audit,exportGift,answerKey,escapeGift};
});
