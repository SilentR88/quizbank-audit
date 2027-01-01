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
    if(header.includes('\t')) {
      const fields=header.split('\t').map(s=>s.trim().toLowerCase());
      if(required.every(k=>fields.includes(k)))return {format:'tsv',split:s=>s.split('\t')};
    }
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
  // Only accept the subset that can be represented by the single-answer model.
  // Never recover by guessing a key or discarding an unsupported question.
  function readGift(lines, accept, add) {
    let block = [], start = 0;
    function parseBlock() {
      if (!block.length) return;
      const source = block.join('\n');
      block = [];
      let at = 0, line = start, title = '';
      const fail = (code, where = line) => add('error', where, code);
      function skipSpace() {
        while (at < source.length && /\s/u.test(source[at])) {
          if (source[at++] === '\n') line++;
        }
      }
      function field(stop) {
        let value = '';
        while (at < source.length && !stop.includes(source[at])) {
          let c = source[at++];
          if (c === '\\') {
            if (at >= source.length || !'\\~=#{}:'.includes(source[at])) return null;
            c = source[at++];
          }
          value += c;
        }
        return value.trim();
      }
      skipSpace();
      if (source.startsWith('$CATEGORY:', at)) return fail('GIFT_CATEGORY');
      if (source.startsWith('::', at)) {
        at += 2;
        title = field(':\n');
        if (!title || !source.startsWith('::', at)) return fail('GIFT_TITLE');
        at += 2;
        skipSpace();
      }
      if (source.startsWith('[plain]', at)) at += 7;
      else if (/^\[(html|markdown|moodle|plain|format)\]/i.test(source.slice(at))) {
        return fail('GIFT_FORMAT');
      }
      const question = field('{}~=#\n');
      if (question === null) return fail('GIFT_ESCAPE');
      if (!question) return fail('QUESTION');
      skipSpace();
      if (source[at++] !== '{') return fail('GIFT_STRUCTURE');
      const options = [];
      let correct = '';
      skipSpace();
      while (at < source.length && source[at] !== '}') {
        const marker = source[at++];
        if (marker === '#') return fail(options.length ? 'GIFT_FEEDBACK' : 'GIFT_TYPE');
        if (marker !== '=' && marker !== '~') return fail('GIFT_TYPE');
        if (options.length === 4) return fail('GIFT_COUNT');
        if (marker === '=' && correct) return fail('GIFT_KEY');
        const text = field('{}~=#\n');
        if (text === null) return fail('GIFT_ESCAPE');
        if (!text) return fail('GIFT_EMPTY_OPTION');
        if (/^%|->/u.test(text)) return fail('GIFT_RESERVED');
        if (/^\[(html|markdown|moodle|plain|format)\]/i.test(text)) return fail('GIFT_FORMAT');
        const letter = letters[options.length];
        options.push({letter, text});
        if (marker === '=') correct = letter;
        skipSpace();
      }
      if (source[at++] !== '}') return fail('GIFT_STRUCTURE');
      skipSpace();
      if (at !== source.length) return fail('GIFT_STRUCTURE');
      if (options.length < 2) return fail('GIFT_COUNT');
      if (!correct) return fail('GIFT_KEY');
      accept(start, question, title, options, correct);
    }
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed) { parseBlock(); continue; }
      if (trimmed.startsWith('//')) {
        // Preserve line offsets for diagnostics if comments occur inside an item.
        if (block.length) block.push('');
        continue;
      }
      if (!block.length) start = i + 1;
      block.push(lines[i]);
    }
    parseBlock();
  }
  function audit(raw, mode = "auto") {
    const issues=[], rows=[], stats={A:0,B:0,C:0,D:0};
    const add=(level,line,code,detail='')=>issues.push({level,line,code,detail});
    raw=String(raw).replace(/^\uFEFF/,'');
    if(raw.length>MAX_CHARS){add('error',0,'TOO_LARGE');return {rows,issues,stats,format:'unknown'};}
    const lines=raw.split(/\r\n|\n|\r/);
    const headIndex=lines.findIndex(l=>l.trim());
    if(headIndex<0){add('error',1,'EMPTY');return {rows,issues,stats,format:'unknown'};}
    const detected = detect(lines[headIndex]);
    const isGift = mode === 'gift' || (mode === 'auto' &&
      detected.format === 'unknown' && (/^\s*(::|\/\/|\$CATEGORY:|\[plain\])/.test(lines[headIndex]) || raw.includes('{')));
    const format = isGift ? 'moodle-gift' : detected.format;
    const seen=new Map(),titles=new Map();
    function accept(line,q,title,options,correct) {
      if(!q)add('error',line,'QUESTION');
      if(options.length<2)add('error',line,'OPTIONS');
      if(!options.some(o=>o.letter===correct))add('error',line,'KEY');
      const keys=options.map(o=>norm(o.text));
      if(new Set(keys).size!==keys.length)add('error',line,'DUP_OPTION');
      if(options.some((o,j)=>o.letter!==letters[j]))add('error',line,'GAP');
      if(options.some(o=>/^%|->/u.test(o.text)))add('error',line,'GIFT_RESERVED');
      if(options.some(o=>/^\[(html|markdown|moodle|plain|format)\]/i.test(o.text)))add('error',line,'GIFT_FORMAT');
      if(q&&seen.has(norm(q)))add('warning',line,'DUP_QUESTION',String(seen.get(norm(q))));
      else if(q)seen.set(norm(q),line);
      if(title&&titles.has(norm(title)))add('warning',line,'DUP_TITLE',String(titles.get(norm(title))));
      else if(title)titles.set(norm(title),line);
      if(options.some(o=>o.letter===correct))stats[correct]++;
      rows.push({line,question:q,title,options,correct});
    }
    if (isGift) {
      readGift(lines, accept, add);
    } else {
      const split = detected.split;
      const header=split(lines[headIndex])?.map(s=>s.trim().toLowerCase())||[];
      if(new Set(header).size!==header.length||required.some(k=>!header.includes(k))){
        add('error',headIndex+1,'HEADER');return {rows,issues,stats,format};
      }
      for(let i=headIndex+1;i<lines.length;i++){
        if(!lines[i].trim())continue;
        const line=i+1,cells=split(lines[i]);
        if(!cells){add('error',line,'CSV_QUOTE');continue;}
        if(cells.length!==header.length){add('error',line,'COLUMNS');continue;}
        const get=k=>(cells[header.indexOf(k)]||'').trim();
        const q=get('question'),title=get('title'),correct=get('correct').toUpperCase();
        const options=letters.map(l=>({letter:l,text:get(l.toLowerCase())})).filter(o=>o.text);
        accept(line,q,title,options,correct);
      }
    }
    if(!rows.length && !(isGift && issues.length))add('error',headIndex+1,'NO_ROWS');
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
  // Edit one parsed question in place, keeping unrelated records and columns.
  function editQuestion(raw, mode, index, draft) {
    const fail = code => ({error: code});
    if (raw.length > MAX_CHARS) return fail('TOO_LARGE');
    if (!draft || typeof draft.question !== 'string' || typeof draft.title !== 'string' ||
        !Array.isArray(draft.answers) || draft.answers.length > 4 ||
        draft.answers.some(a=>typeof a !== 'string')) return fail('EDITOR_SOURCE');
    const question = draft.question.trim(), title = draft.title.trim();
    const answers = letters.map((_,i) => (draft.answers[i] || '').trim());
    const correct = draft.correct;
    if ([draft.question,draft.title,...draft.answers].some(v=>/[\r\n]/.test(v))) return fail('ONE_LINE');
    if (!question) return fail('QUESTION');
    if (answers.filter(Boolean).length < 2) return fail('OPTIONS');
    if (!answers[letters.indexOf(correct)]) return fail('KEY');
    const options = answers.map((text,i)=>({letter:letters[i],text})).filter(o=>o.text);
    if (options.some((o,i)=>o.letter!==letters[i])) return fail('GAP');
    if (new Set(options.map(o=>norm(o.text))).size!==options.length) return fail('DUP_OPTION');
    if (options.some(o=>/^%|->/.test(o.text))) return fail('GIFT_RESERVED');
    if (options.some(o=>/^\[(html|markdown|moodle|plain|format)\]/i.test(o.text))) return fail('GIFT_FORMAT');
    const fresh = !raw.trim();
    const bank = fresh ? {rows:[],issues:[],format:mode==='table'?'tsv':'moodle-gift'} : audit(raw,mode);
    const append = index === null;
    const row = bank.rows[index];
    if (!append && (!Number.isInteger(index) || !row)) return fail('EDITOR_SOURCE');
    if (bank.format === 'unknown' || bank.issues.some(i=>i.code==='HEADER')) return fail('EDITOR_SOURCE');
    if (append && bank.issues.some(i=>i.level==='error' && i.code!=='NO_ROWS')) return fail('EDITOR_SOURCE');
    const eol = raw.match(/\r\n|\r|\n/)?.[0] || '\n';
    const lines = raw.split(/\r\n|\r|\n/);
    const start = append ? lines.length : row.line-1;
    let end = start+1, replacement;
    if (bank.format === 'moodle-gift') {
      const prefix = title ? '::'+escapeGift(title)+'::' : '';
      const items = options.map(o=>'  '+(o.letter===correct?'=':'~')+escapeGift(o.text));
      replacement=[prefix+'[plain]'+escapeGift(question)+' {',...items,'}'].join(eol);
      if (!append) {
        while(end<lines.length && lines[end].trim()) end++;
        const comments=lines.slice(start,end).filter(l=>l.trimStart().startsWith('//'));
        if(comments.length) replacement=comments.join(eol)+eol+replacement;
        if(start===0 && raw.startsWith('\uFEFF')) replacement='\uFEFF'+replacement;
      }
    } else {
      const header = fresh ? 'question\tA\tB\tC\tD\tcorrect\ttitle' : lines.find(l=>l.trim()).replace(/^\uFEFF/,'');
      const {split,format}=detect(header);
      const fields=split(header).map(k=>k.toLowerCase().trim());
      if(title && !fields.includes('title'))return fail('NO_TITLE_COLUMN');
      const original=append?[]:split(lines[start]);
      const changed=new Map([['question',question],['title',title],['correct',correct],
        ...letters.map((letter,i)=>[letter.toLowerCase(),answers[i]])]);
      const cells=fields.map((field,i)=>changed.get(field)??original[i]??'');
      if(format==='tsv'){
        if(cells.some(v=>v.includes('\t')))return fail('ONE_LINE');
        replacement=cells.join('\t');
      }else{
        replacement=cells.map(v=>'"'+v.replace(/"/g,'""')+'"').join(format==='csv-comma'?',':';');
      }
      if(fresh) replacement=header+eol+replacement;
    }
    let source;
    if (fresh) source=replacement+eol;
    else if (append) {
      const boundary = /[\r\n]$/.test(raw)?'':eol;
      source=raw+boundary+(bank.format==='moodle-gift'?eol:'')+replacement+eol;
    } else {
      // Slice the original string so even mixed line endings outside the edit survive.
      const breaks = raw.matchAll(/\r\n|\r|\n/g);
      let offset=0, stop=raw.length, n=0;
      for(const br of breaks){
        n++;
        if(n===start)offset=br.index+br[0].length;
        if(n===end){stop=br.index;break;}
      }
      source=raw.slice(0,offset)+replacement+raw.slice(stop);
    }
    if(source.length>MAX_CHARS)return fail('TOO_LARGE');
    const after=audit(source,mode);
    const saved=after.rows[append?bank.rows.length:index];
    if(after.rows.length!==bank.rows.length+Number(append) || !saved ||
       saved.question!==question || saved.title!==title || saved.correct!==correct ||
       JSON.stringify(saved.options)!==JSON.stringify(options))return fail('EDITOR_SOURCE');
    return {source, result:after};
  }
  return {editQuestion,audit,exportGift,answerKey,escapeGift,variant,worksheet};
});
