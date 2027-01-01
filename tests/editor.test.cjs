/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const {editQuestion,audit,exportGift}=require('../core.js');
const draft=Object.freeze({title:'SQL: 1',question:'2 + 2 = ?',answers:Object.freeze(['3','4','5','']),correct:'B'});
function save(raw,index,data=draft,mode='auto'){
  const out=editQuestion(raw,mode,index,data);
  assert.equal(out.error,undefined);
  assert.deepEqual(out.result,audit(out.source,mode));
  return out;
}
test('new GIFT preserves title, key and literal control characters',()=>{
  const answers=['C#','{x} = ~','C:\\temp','a:b'];
  const {result}=save('',null,{...draft,answers});
  assert.equal(result.format,'moodle-gift');
  const [item]=audit(exportGift(result)).rows;
  assert.equal(item.correct,'B');
  assert.equal(item.title,draft.title);
  assert.deepEqual(item.options.map(o=>o.text),answers);
});
test('fresh table gets a header and supports adding a second item',()=>{
  const first=save('',null,draft,'table');
  assert.equal(first.result.format,'tsv');
  const second=save(first.source,null,{...draft,question:'Next?',title:'2',correct:'C'});
  assert.ok(second.source.startsWith(first.source));
  assert.deepEqual(second.result.rows.map(r=>r.correct),['B','C']);
});
test('preserves adjacent GIFT records, comments and mixed line endings',()=>{
  const before='// exam\r\nFirst {=1 ~2}\n\n';
  const after='\r\n\r\nLast {~0 =1}';
  const out=save(before+'Old {\n// note\n~A =B\n}'+after,1);
  assert.ok(out.source.startsWith(before+'// note'));
  assert.ok(out.source.endsWith(after));
  assert.deepEqual(out.result.rows.map(q=>q.correct),['A','B','B']);
});
test('GIFT edit retains the BOM and supports appending after an unterminated line',()=>{
  const out=save('\uFEFFQ {=1 ~2}',0);
  assert.ok(out.source.startsWith('\uFEFF'));
  assert.equal(save(out.source,null).result.rows.length,2);
});
for(const delimiter of [',',';']){
  test('CSV '+delimiter+' preserves unknown cells, quotes and another row',()=>{
    const head=['Correct','question','topic','A','B','C','D','title'].join(delimiter);
    const raw=[head,['A','Old','"unit, ""1""; 2"','True','False','','','Title'].join(delimiter),
      ['B','Next','abc','x','y','','','t'].join(delimiter)].join('\r\n');
    const out=save(raw,0,{...draft,question:'A, B; "C"?'});
    assert.ok(out.source.includes('"unit, ""1""; 2"'));
    assert.equal(out.source.split('\r\n')[2],raw.split('\r\n')[2]);
    assert.deepEqual(out.result.rows.map(q=>q.correct),['B','B']);
    assert.equal(out.result.rows[0].question,'A, B; "C"?');
  });
}
test('repairs invalid table keys without removing another invalid row',()=>{
  const raw='C\tcorrect\tB\tA\tD\tquestion\tunit\n\tX\t2\t1\t\tOld\txyz\n\tX\t4\t3\t\tNext\tfoo';
  const out=save(raw,0,{...draft,title:''});
  assert.ok(out.source.includes('\txyz\n'));
  assert.deepEqual(out.result.issues.map(i=>[i.line,i.code]),[[3,'KEY']]);
});
test('a table with no title column never silently drops a title',()=>{
  const head='question,A,B,C,D,correct';
  assert.equal(editQuestion(head,'auto',null,draft).error,'NO_TITLE_COLUMN');
  const out=save(head,null,{...draft,title:''});
  assert.equal(out.result.rows.length,1);
});
test('editing a valid question does not discard an unsupported GIFT block',()=>{
  const bad='\n\nOther {=1#feedback ~2}';
  const raw='Question {=1 ~2}'+bad;
  assert.ok(save(raw,0).source.endsWith(bad));
  assert.equal(editQuestion(raw,'auto',null,draft).error,'EDITOR_SOURCE');
  assert.equal(editQuestion(raw,'auto',1,draft).error,'EDITOR_SOURCE');
});
for(const [error,patch] of [
  ['ONE_LINE',{question:'One\ntwo'}],['KEY',{correct:'D'}],['KEY',{correct:''}],
  ['DUP_OPTION',{answers:['Test',' test ']}],['QUESTION',{question:' '}],
  ['OPTIONS',{answers:['','4']}],['GAP',{answers:['','4','5']}],
  ['GIFT_RESERVED',{answers:['%50%','2']}],['GIFT_FORMAT',{answers:['[html]x','2']}],
  ['EDITOR_SOURCE',{answers:['1','2','3','4','5']}],['TOO_LARGE',{question:'x'.repeat(2_000_000)}]
]){
  test('rejects '+error+' before applying an edit',()=>{
    assert.deepEqual(editQuestion('','auto',null,{...draft,...patch}),{error});
  });
}
