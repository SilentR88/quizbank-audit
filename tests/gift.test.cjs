/* SPDX-License-Identifier: MIT */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {audit,exportGift,variant,worksheet,answerKey} = require('../core.js');

const example = '::SQL::[plain]Which command reads rows? {\n  ~UPDATE\n  =SELECT\n  ~INSERT\n}\n\n2 + 3? { =5 ~4 }';
const semantic = r => r.rows.map(({line, ...row}) => row);

test('GIFT supports both inline and vertically listed answers', () => {
  const r = audit(example);
  assert.equal(r.format, 'moodle-gift');
  assert.deepEqual(r.issues, []);
  assert.deepEqual(r.rows.map(x => [x.title, x.line, x.correct]), [['SQL',1,'B'],['',7,'A']]);
  assert.equal(answerKey(r),'1. B — SELECT\n2. A — 5\n');
  assert.deepEqual(r.stats,{A:1,B:1,C:0,D:0});
});

test('UTF-8 BOM, CRLF, standalone comments and original source positions', () => {
  const r = audit('\uFEFF// test\r\n::Москва::\r\nСтолица России?\r\n{\r\n// comment\r\n=Москва\r\n~Тула\r\n}\r\n\r\nСтолица России? {~Тула =Москва}');
  assert.equal(r.rows[0].line,2);
  assert.equal(r.rows[0].title,'Москва');
  assert.deepEqual(r.issues,[{level:'warning',line:10,code:'DUP_QUESTION',detail:'2'}]);
});

test('v0.2 GIFT output survives import and re-export including reserved symbols', () => {
  const specials = 'A\\B ~ # : = {x} ::end::';
  const original = audit('question\tA\tB\tC\tD\tcorrect\ttitle\n'+
    [specials,'yes',specials,'other','fourth','B',specials].join('\t'));
  const gift=exportGift(original), restored=audit(gift);
  assert.deepEqual(restored.issues,[]);
  assert.deepEqual(semantic(restored),semantic(original));
  assert.equal(exportGift(restored),gift);
});

test('mixed answer counts and keys survive 40 shuffled round trips', () => {
  const input = Array.from({length:24},(_,i) => {
    const n=2+i%3;
    const answers=Array.from({length:n},(_,j)=>(j===Math.floor(i/3)%n?'=':'~')+'Option '+j);
    return '::ID'+i+'::Question '+i+' {'+answers.join(' ')+'}';
  }).join('\n\n');
  const bank=audit(input);
  assert.equal(bank.rows.length,24);
  for (let i=0;i<40;i++) {
    const v=variant(bank,i,'B'), restored=audit(exportGift(v));
    assert.deepEqual(semantic(restored),semantic(v));
    assert.equal(answerKey(restored),answerKey(v));
    assert.equal(worksheet(restored),worksheet(v));
  }
});

test('failed blocks prevent partial exports even when other items are valid', () => {
  const bad=audit('First {=OK ~No}\n\nSecond {\n~No\n=Yes\n=Maybe\n}\n\nThird {=True ~False}');
  assert.equal(bad.rows.length,2);
  assert.equal(bad.issues[0].line,6);
  for(const fn of [exportGift,answerKey,worksheet,variant])assert.throws(()=>fn(bad));
});

test('explicit modes handle ambiguous input without changing spreadsheet detection', () => {
  assert.equal(audit(example,'table').issues[0].code,'HEADER');
  assert.equal(audit('Stem without block','gift').issues[0].code,'GIFT_STRUCTURE');
  assert.equal(audit('question,A,B,C,D,correct\n{Q},A,B,,,A').format,'csv-comma');
  assert.equal(audit('question\tA\tB\tC\tD\tcorrect\n{Q}\tA\tB\t\t\tA').format,'tsv');
});

for (const [label,source,code] of [
  ['multiple keys','Q {=A =B ~C}','GIFT_KEY'],
  ['missing key','Q {~A ~B}','GIFT_KEY'],
  ['empty distractor','Q {=A ~}','GIFT_EMPTY_OPTION'],
  ['empty question','::Title:: {=A ~B}','QUESTION'],
  ['true/false','Q {TRUE}','GIFT_TYPE'],
  ['numeric','Q {#42}','GIFT_TYPE'],
  ['short answer','Q {=A}','GIFT_COUNT'],
  ['five options','Q {=A ~B ~C ~D ~E}','GIFT_COUNT'],
  ['feedback','Q {~A#Try again =B}','GIFT_FEEDBACK'],
  ['weights','Q {~%50%A ~%50%B}','GIFT_RESERVED'],
  ['matching','Q {=a -> x =b -> y}','GIFT_RESERVED'],
  ['HTML stem','::T::[html]<b>Q</b> {=a ~b}','GIFT_FORMAT'],
  ['formatted answer','Q {=[html]a ~b}','GIFT_FORMAT'],
  ['unsupported escapes','Q {=x\\y ~z}','GIFT_ESCAPE'],
  ['category','$CATEGORY: course\n\nQ {=A ~B}','GIFT_CATEGORY'],
  ['unclosed title','::Title Q {=A ~B}','GIFT_TITLE'],
  ['unclosed brace','Q {=A ~B','GIFT_STRUCTURE'],
  ['missing word','Q {=A ~B} text','GIFT_STRUCTURE'],
  ['no blank line','Q {=A ~B}\nQ2 {=A ~B}','GIFT_STRUCTURE'],
  ['duplicate choices','Q {=One ~ONE}','DUP_OPTION'],
  ['comments only','// nothing','NO_ROWS']
]) test('blocks '+label, () => {
  const r=audit(source);
  assert.ok(r.issues.some(i=>i.level==='error'&&i.code===code),JSON.stringify(r.issues));
  assert.throws(()=>exportGift(r));
});

test('CLI detects .txt, writes a valid GIFT, and refuses broken input', t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quizbank-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const src=path.join(dir,'source.txt'),out=path.join(dir,'result.gift');
  const run=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'../cli.cjs'),src,...args],{encoding:'utf8'});
  fs.writeFileSync(src,example);
  const ok=run('--gift',out);
  assert.equal(ok.status,0);
  assert.equal(JSON.parse(ok.stdout).format,'moodle-gift');
  assert.equal(answerKey(audit(fs.readFileSync(out,'utf8'))),answerKey(audit(example)));
  assert.equal(run('--gift',out).status,2);
  assert.equal(run('--format','wrong').status,2);
  fs.writeFileSync(src,'Q {~A ~B}');
  assert.equal(run('--format','gift','--gift',out+'.bad').status,1);
  assert.equal(fs.existsSync(out+'.bad'),false);
});

test('tab indentation on the first GIFT line does not select table mode',()=>{
  const r=audit('\t::Title::Q {=a ~b}');
  assert.equal(r.format,'moodle-gift');
  assert.equal(r.rows[0].title,'Title');
});

test('spreadsheet answers with a GIFT format prefix cannot change on re-import',()=>{
  const r=audit('question,A,B,C,D,correct\nQ,[html]a,b,,,A');
  assert.ok(r.issues.some(i=>i.code==='GIFT_FORMAT'));
  assert.throws(()=>exportGift(r));
});
