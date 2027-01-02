/* SPDX-License-Identifier: MIT */
// Compare exported banks with Moodle's own qformat_gift::readquestion.
// Runs on GitHub Actions. To opt in locally with PHP CLI installed:
// MOODLE_GIFT_READER=/path/to/question/format/gift/format.php npm test
// Ordinary local test runs remain offline. No user files are sent anywhere.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {audit, exportGift, variant, editQuestion} = require('../core.js');

// Identical source in v5.0.0 (question/...) and v5.1.0 (public/question/...).
const url = 'https://raw.githubusercontent.com/moodle/moodle/v5.1.0/public/question/format/gift/format.php';
const digest = 'b40c1b499038bfb242d5673c6dabb45f8a756a940128ac25be9f09c423df2126';

async function readerSource() {
  if (process.env.MOODLE_GIFT_READER) return fs.readFileSync(process.env.MOODLE_GIFT_READER);
  const response = await fetch(url, {signal: AbortSignal.timeout(20000), redirect: 'error'});
  assert.equal(response.status, 200);
  return Buffer.from(await response.arrayBuffer());
}

// Supply only the surrounding services. Moodle parses the GIFT fields, detects
// the question type and computes fractions. No DB, enrolment or course import.
const harness = String.raw`
const MOODLE_INTERNAL = true, FORMAT_MOODLE = 0, FORMAT_HTML = 1, FORMAT_PLAIN = 2, FORMAT_MARKDOWN = 4;
function get_config($plugin, $key) { return 'abc'; }
class qformat_default {
    function defaultquestion() { return new stdClass(); }
    function clean_question_name($name) { return trim($name); }
    function add_blank_combined_feedback($question) { return $question; }
}
require $argv[1];
$reader = new qformat_gift();
$results = [];
foreach (preg_split('/\n\s*\n/', trim(stream_get_contents(STDIN))) as $block) {
    $q = $reader->readquestion(explode("\n", $block));
    $results[] = [
        $q->qtype, $q->single, $q->name, $q->questiontext, $q->questiontextformat,
        array_column($q->answer, 'text'), array_values($q->fraction)
    ];
}
echo json_encode($results, JSON_THROW_ON_ERROR);
`;

function fixtures() {
  const table = [
    ['question','A','B','C','D','correct','title'],
    ['Какой язык использует # в названии?', 'Java', 'C#', '', '', 'B', 'Языки: 1'],
    ['2 + 3 = ?', '5', '7', '8', '', 'A', ''],
    ['Select a set', 'x = y', 'x ~ y', 'C:\\temp', '{a:b}', 'D', 'Symbols']
  ].map(row => row.join('\t')).join('\n');
  const bank = audit(table);
  const edit = editQuestion(table, 'table', null, {
    title:'SQL', question:'Read rows?', answers:['UPDATE','CREATE','SELECT','DELETE'], correct:'C'
  });
  assert.equal(edit.error, undefined);
  const banks = [bank,edit.result];
  for (const label of ['A','B']) {
    for (let seed=1; seed<=10; seed++) banks.push(variant(edit.result, seed, label));
  }
  return banks;
}

test('Moodle fixtures cover 87 questions, all key positions and 2–4 options', () => {
  const rows = fixtures().flatMap(bank => bank.rows);
  assert.equal(rows.length, 87);
  assert.deepEqual(new Set(rows.map(r => r.correct)), new Set('ABCD'));
  assert.deepEqual(new Set(rows.map(r => r.options.length)), new Set([2,3,4]));
  for (const bank of fixtures()) assert.ok(exportGift(bank).length);
});

test('Moodle GIFT reader preserves prompts, option order and grades across 22 banks', {
  skip: !process.env.MOODLE_GIFT_READER && process.env.GITHUB_ACTIONS !== 'true'
    ? 'Set MOODLE_GIFT_READER to the pinned format.php to run offline' : false
}, async t => {
  const bytes = await readerSource();
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, 'Unexpected Moodle reader source');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quizbank-moodle-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const file = path.join(dir,'format.php');
  fs.writeFileSync(file, bytes, {flag:'wx'});
  const banks = fixtures();
  const input = banks.map(exportGift).join('\n');
  const run = spawnSync('php', ['-n','-r',harness,'--',file], {input, encoding:'utf8',timeout:15000});
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const expected = banks.flatMap(bank => bank.rows.map((r,i) => [
    'multichoice', 1, r.title || 'Q'+(i+1), r.question, 2,
    r.options.map(o => o.text), r.options.map(o => Number(o.letter === r.correct))
  ]));
  assert.deepEqual(JSON.parse(run.stdout), expected);
});
