/* SPDX-License-Identifier: MIT */
'use strict';
const $=id=>document.getElementById(id);
const dictionaries={
 en:{tag:'Check question banks before importing them into Moodle.',source:'1. Question bank (TSV)',help:'Paste a spreadsheet with columns question, A, B, C, D, correct (A–D), and optional title. One question per row. Leave unused options empty.',demo:'Load example',template:'Download template',check:'Run audit',audit:'2. Quality report',questions:'Questions',errors:'Errors',warnings:'Warnings',positions:'Correct answer positions',output:'3. GIFT preview',gift:'Download GIFT',key:'Answer key',report:'JSON report',privacy:'Offline by design · No uploads, analytics, or accounts · Supports single-answer multiple choice only · MIT license · Independent of Moodle.',dirty:'Run the audit to update the report.',ok:'No issues found by this audit.',done:'Audit complete.',fileError:'Could not read the file as UTF-8.',line:'Row',bank:'Bank',EMPTY:'Input is empty.',HEADER:'Missing or duplicate headers. Required: question, A, B, C, D, correct.',COLUMNS:'Unexpected number of columns.',QUESTION:'Missing question text.',OPTIONS:'At least two options are required.',KEY:'Correct answer must refer to a nonempty option A–D.',DUP_OPTION:'Duplicate answer options.',GAP:'There is an empty option before a filled option.',GIFT_RESERVED:'Answer begins with % or contains ->; unsupported by this exporter.',DUP_QUESTION:'Duplicate question; first occurrence at row',DUP_TITLE:'Duplicate title; first occurrence at row',NO_ROWS:'No question rows.',BIAS:'Potential position bias among questions with four options:'},
 ru:{tag:'Проверьте банк заданий перед импортом в Moodle.',source:'1. Банк заданий (TSV)',help:'Скопируйте таблицу с колонками question, A, B, C, D, correct (A–D) и необязательной title. Один вопрос в строке. Лишние варианты оставляйте пустыми.',demo:'Загрузить пример',template:'Скачать шаблон',check:'Проверить',audit:'2. Отчёт о качестве',questions:'Вопросы',errors:'Ошибки',warnings:'Замечания',positions:'Позиции правильных ответов',output:'3. Предпросмотр GIFT',gift:'Скачать GIFT',key:'Ключ ответов',report:'Отчёт JSON',privacy:'Работает офлайн · Без загрузки данных, аналитики и аккаунтов · Только задания с одним правильным ответом · Лицензия MIT · Независимый проект.',dirty:'Запустите проверку, чтобы обновить отчёт.',ok:'Проверка не выявила замечаний.',done:'Проверка завершена.',fileError:'Не удалось прочитать файл в UTF-8.',line:'Строка',bank:'Банк',EMPTY:'Нет данных.',HEADER:'Нет нужных заголовков или они повторяются. Нужны: question, A, B, C, D, correct.',COLUMNS:'Неверное количество столбцов.',QUESTION:'Нет текста вопроса.',OPTIONS:'Нужно не менее двух вариантов.',KEY:'Правильный ответ должен указывать на заполненный вариант A–D.',DUP_OPTION:'Повторяющиеся варианты ответа.',GAP:'Есть пустой вариант перед заполненным.',GIFT_RESERVED:'Ответ начинается с % или содержит ->; экспорт не поддерживается.',DUP_QUESTION:'Повтор вопроса; первая строка',DUP_TITLE:'Повтор названия; первая строка',NO_ROWS:'Нет строк с вопросами.',BIAS:'Возможный перекос правильных ответов в заданиях с четырьмя вариантами:'}
};
const header='question\tA\tB\tC\tD\tcorrect\ttitle';
const samples={en:[header,'What does SQL stand for?\tStructured Query Language\tSimple Queue Logic\tSystem Query List\tStandard Quality Level\tA\tSQL','Which is a primary key?\tA color\tA unique row identifier\tA file name\tA comment\tB\tKeys'],ru:[header,'Что обозначает SQL?\tЯзык структурированных запросов\tГрафический редактор\tТип процессора\tПротокол почты\tA\tSQL','Что такое первичный ключ?\tЦвет таблицы\tУникальный идентификатор строки\tИмя файла\tКомментарий\tB\tКлючи']};
let lang='en', result=null;
const t=k=>dictionaries[lang][k]||k;
function download(name,data,type='text/plain;charset=utf-8') {const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function render(){
  $('total').textContent=result?.rows.length||0;
  $('errors').textContent=result?.issues.filter(i=>i.level==='error').length||0;
  $('warnings').textContent=result?.issues.filter(i=>i.level==='warning').length||0;
  const bars=$('bars'); bars.replaceChildren();const sum=Object.values(result?.stats||{}).reduce((a,b)=>a+b,0);
  for(const l of ['A','B','C','D']){const n=result?.stats[l]||0;const b=document.createElement('div');b.className='bar';const label=document.createElement('span');label.textContent=l;const track=document.createElement('div');track.className='track';const fill=document.createElement('div');fill.className='fill';fill.style.width=`${sum?n/sum*100:0}%`;track.append(fill);const num=document.createElement('span');num.textContent=n;b.append(label,track,num);bars.append(b);}
  const list=$('issues');list.replaceChildren();
  for(const i of result?.issues||[]){const d=document.createElement('div');d.className='issue '+i.level;d.textContent=`${i.line?t('line')+' '+i.line:t('bank')} · ${t(i.code)} ${i.detail}`;list.append(d);}
  if(result && !result.issues.length)list.textContent=t('ok');
  const can=!!result&&!result.issues.some(i=>i.level==='error');$('gift').disabled=$('key').disabled=!can;$('report').disabled=!result;
  $('preview').textContent=can?QuizBank.exportGift(result):'';
  $('status').textContent=t(result?'done':'dirty');
}
function check(){result=QuizBank.audit($('input').value);render();}
function dirty(){result=null;render();}
$('lang').addEventListener('change',()=>{lang=$('lang').value;document.documentElement.lang=lang;document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));render();});
$('demo').addEventListener('click',()=>{$('input').value=samples[lang].join('\n');check();});
$('template').addEventListener('click',()=>download('quiz-template.tsv',samples[lang].join('\n')+'\n','text/tab-separated-values;charset=utf-8'));
$('input').addEventListener('input',dirty);$('check').addEventListener('click',check);
$('file').addEventListener('change',async()=>{const f=$('file').files[0];if(!f)return;try{$('input').value=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());check();}catch(e){$('input').value='';dirty();$('status').textContent=t('fileError');}});
$('gift').addEventListener('click',()=>download('questions.gift.txt',QuizBank.exportGift(result)));
$('key').addEventListener('click',()=>download('answer-key.txt',QuizBank.answerKey(result)));
$('report').addEventListener('click',()=>download('audit.json',JSON.stringify(result,null,2)+'\n','application/json'));
render();
