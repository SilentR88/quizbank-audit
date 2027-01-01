/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const {audit, exportGift, variant} = require('./core.js');
const header = 'question\tA\tB\tC\tD\tcorrect\ttitle';
function fixture(n, corrupt = false) {
  const rows = Array.from({length:n}, (_,i) => [
    'Synthetic item ' + i,
    'Choice A', 'Choice B', 'Choice C', 'Choice D',
    'ABCD'[i % 4], 'Item ' + i
  ]);
  if (corrupt) {
    // Separate known faults; questions have fewer than five distinct tokens
    // so no heuristic near-duplicate warnings obscure the exact expectations.
    rows[0][0] = '';
    rows[1][5] = 'Z';
    rows[2][2] = rows[2][1];
    rows[3][0] = rows[4][0];
  }
  return [header,...rows.map(r=>r.join('\t'))].join('\n');
}
function median(fn, runs = 7) {
  fn(); // warm-up
  const times = [];
  for(let i=0;i<runs;i++){
    const start=performance.now(); fn(); times.push(performance.now()-start);
  }
  return Number(times.sort((a,b)=>a-b)[Math.floor(times.length/2)].toFixed(2));
}
function run(n) {
  const clean=fixture(n), broken=fixture(n,true), good=audit(clean), bad=audit(broken);
  assert.equal(good.rows.length,n);
  assert.equal(good.issues.filter(i=>i.level==='error').length,0);
  assert.deepEqual(bad.issues.filter(i=>i.level==='error').map(i=>i.code).sort(),['DUP_OPTION','KEY','QUESTION']);
  assert.equal(bad.issues.filter(i=>i.code==='DUP_QUESTION').length,1);
  assert.throws(()=>exportGift(bad));
  assert.equal(variant(good,'benchmark','A').rows.length,n);
  return {rows:n,audit_ms:median(()=>audit(clean)),variant_ms:median(()=>variant(good,'benchmark','A')),gift_ms:median(()=>exportGift(good)),injected_faults_detected:4,similarity_scan:n<=2000?'enabled (short questions excluded)':'skipped by limit'};
}
if(require.main===module){
  console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,method:'Synthetic data; median of seven runs after warm-up; milliseconds; no human usage measured',results:[100,1000,5000].map(run)},null,2));
}
module.exports={fixture,run};
