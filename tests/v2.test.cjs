const {test}=require('node:test');
const assert=require('node:assert/strict');
const {audit,exportGift,answerKey,variant,worksheet}=require('../core.js');
const tsv='question\tA\tB\tC\tD\tcorrect\ttitle\n';
const csv='question,A,B,C,D,correct,title\n';
test('comma CSV with quoted comma and escaped double quotes',()=>{
  const r=audit(csv+'"Choose, carefully","Say ""yes""",No,,,A,Title\n');
  assert.equal(r.format,'csv-comma');assert.deepEqual(r.issues,[]);
  assert.equal(r.rows[0].question,'Choose, carefully');assert.equal(r.rows[0].options[0].text,'Say "yes"');
});
test('semicolon CSV, quoted header, BOM and CRLF',()=>{
  const r=audit('\uFEFF"question";"A";"B";"C";"D";"correct";"title"\r\n"Что это; значит?";Да;Нет;;;B;Тест\r\n');
  assert.equal(r.format,'csv-semicolon');assert.equal(r.rows[0].question,'Что это; значит?');
  assert.deepEqual(r.issues,[]);assert.match(exportGift(r),/=Нет/);
});
test('CSV invalid quoting and unsupported embedded newlines reject export',()=>{
  const r=audit(csv+'"Unclosed,Yes,No,,,A,T\n');
  assert.ok(r.issues.some(i=>i.code==='CSV_QUOTE'));assert.throws(()=>exportGift(r));
  const multiline=audit(csv+'"Line one\nLine two",Yes,No,,,A,T\n');
  assert.ok(multiline.issues.some(i=>i.code==='CSV_QUOTE'));assert.throws(()=>exportGift(multiline));
});
test('quoted literal text in original TSV remains literal',()=>{
  const r=audit(tsv+'Q\t"one"\tTwo\t\t\tA\tt');
  assert.equal(r.rows[0].options[0].text,'"one"');assert.deepEqual(r.issues,[]);
});
test('near duplicates of long questions are flagged without conflating exact duplicates',()=>{
  const r=audit(tsv+'What is the primary purpose of database indexing?\tA\tB\t\t\tA\t\nWhat is the primary purpose of database indexing today?\tC\tD\t\t\tB\t\nWhat is the primary purpose of database indexing?\tC\tD\t\t\tB\t');
  assert.ok(r.issues.some(i=>i.code==='NEAR_DUPLICATE'&&i.line===3&&i.detail==='2'));
  assert.ok(r.issues.some(i=>i.code==='DUP_QUESTION'&&i.line===4));
  assert.equal(r.issues.filter(i=>i.code==='NEAR_DUPLICATE').length,1);
});
test('near-duplicate similarity cap is explicit',()=>{
  const r=audit(tsv+Array.from({length:2001},(_,i)=>'Q'+i+'\tA\tB\t\t\tA\t').join('\n'));
  assert.ok(r.issues.some(i=>i.code==='SIMILARITY_LIMIT'));
});
test('oversized input returns a blocking error',()=>assert.equal(audit('x'.repeat(2_000_001)).issues[0].code,'TOO_LARGE'));
function bank(){
  return audit(tsv+Array.from({length:20},(_,i)=>{
    const n=2+i%3;const choices=Array.from({length:4},(_,j)=>j<n?'Answer '+i+'-'+j:'');
    return ['Unique question '+i,...choices,'A','Title '+i].join('\t');
  }).join('\n'));
}
test('variant deterministic, changes seed/label, and preserves every correct answer',()=>{
  const r=bank(),before=JSON.stringify(r),a=variant(r,'class-1','A'),b=variant(r,'class-1','B');
  assert.deepEqual(a,variant(r,'class-1','A'));
  assert.notDeepEqual(a.rows,b.rows);assert.notDeepEqual(a.rows,variant(r,'class-2','A').rows);
  assert.equal(JSON.stringify(r),before);
  for(const v of [a,b])for(const row of v.rows){
    const original=r.rows.find(x=>x.line===row.line);
    assert.equal(row.options.find(o=>o.letter===row.correct).text,original.options.find(o=>o.letter===original.correct).text);
    assert.deepEqual(row.options.map(o=>o.text).sort(),original.options.map(o=>o.text).sort());
  }
});
test('variant correct positions are balanced within each option-count group',()=>{
  const v=variant(bank(),'seed');
  for(const n of [2,3,4]){
    const rows=v.rows.filter(r=>r.options.length===n);
    const counts=Array.from({length:n},(_,i)=>rows.filter(r=>r.correct==='ABCD'[i]).length);
    assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
  }
});
test('student worksheet contains no answer markers; matching key and GIFT work',()=>{
  const v=variant(bank(),'class','B'),sheet=worksheet(v,'Variant B');
  assert.ok(sheet.startsWith('Variant B\n\n1. '));assert.ok(sheet.includes('   A. '));
  assert.ok(!sheet.includes('::'));assert.equal(answerKey(v).trimEnd().split('\n').length,20);
  assert.ok(exportGift(v).includes('::'));
});
test('invalid bank cannot produce worksheet or variant',()=>{
  const r=audit(tsv+'Q\tOne\t\t\t\tD\t');
  assert.throws(()=>worksheet(r));assert.throws(()=>variant(r));
});
