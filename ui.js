/* SPDX-License-Identifier: MIT */
'use strict';
const $=id=>document.getElementById(id);
const dictionaries={
 en:{
 newQuestion:'Add question',chooseQuestion:'Question no.',editQuestion:'Edit question',undo:'Undo edit',saveSource:'Download source',
 editTitle:'Title (optional)',editPrompt:'Question text',markCorrect:'Enter 2–4 answers and select the correct one',
 studentPreview:'Student preview',saveEdit:'Save question',cancelEdit:'Cancel',
 ONE_LINE:'Keep each field on one line and avoid tabs in TSV.',EDITOR_SOURCE:'Check the format and fix source errors before saving.',
 NO_TITLE_COLUMN:'This table has no title column. Clear the title or add a title column to the source.',
 'moodle-gift':'Moodle GIFT',giftDemo:'GIFT example',inputMode:'Input format',auto:'Automatic',tables:'CSV / TSV',fileLabel:'Open GIFT, CSV or TSV file',inputLabel:'Question bank in GIFT, CSV or TSV',filterLabel:'Filter issues',
 GIFT_CATEGORY:'Category directives cannot be preserved. Import one category at a time without the directive.',
 GIFT_TITLE:'Use ::Title:: before the question or omit the title.',
 GIFT_FORMAT:'Only plain text is supported. Remove formatting after reviewing the content.',
 GIFT_ESCAPE:'Unsupported backslash escape. Check the original text.',
 GIFT_STRUCTURE:'Expected a question followed by {answers}. Separate questions with a blank line.',
 GIFT_FEEDBACK:'Feedback cannot be preserved. Keep the original GIFT file.',
 GIFT_TYPE:'Use single-answer multiple choice with = and ~ markers.',
 GIFT_COUNT:'Each question needs 2–4 answers.',
 GIFT_KEY:'Mark exactly one correct answer with =.',
 GIFT_EMPTY_OPTION:'An answer marker has no answer text.',

 tag:'Check question banks, export GIFT, create printable quiz variants.',source:'1. Create or import questions',help:'Paste or open GIFT, CSV or TSV. For GIFT, separate questions with a blank line and mark one correct answer (=) and 1–3 alternatives (~). For tables, use question, A, B, C, D, correct and optional title.',
 demo:'Table example',template:'TSV template',csvTemplate:'CSV template',check:'Run audit',audit:'2. Quality report',questions:'Questions',errors:'Errors',warnings:'Warnings',positions:'Correct answer positions',output:'3. Moodle GIFT export',
 giftHelp:'Resolve all errors to enable export. Review warnings before importing.',gift:'Download GIFT',key:'Answer key',report:'JSON report',privacy:'Local processing · No uploads, analytics or accounts · Single-answer multiple choice · MIT license · Independent of Moodle.',
 sourceLink:'Source code & feedback',dirty:'Run the audit to update the report.',ok:'No issues found by this audit.',done:'Audit complete.',fileError:'Could not read the file as UTF-8.',line:'Row',bank:'Bank',
 EMPTY:'Input is empty.',HEADER:'Missing or duplicate headers. Required: question, A, B, C, D, correct.',COLUMNS:'Unexpected number of columns.',QUESTION:'Missing question text.',OPTIONS:'At least two options are required.',KEY:'Correct answer must refer to a nonempty option A–D.',DUP_OPTION:'Duplicate answer options.',
 GAP:'There is an empty option before a filled option.',GIFT_RESERVED:'Answer begins with % or contains ->; unsupported by this exporter.',DUP_QUESTION:'Duplicate question; first occurrence at row',DUP_TITLE:'Duplicate title; first occurrence at row',NO_ROWS:'No question rows.',BIAS:'Potential position bias among questions with four options:',
 CSV_QUOTE:'Invalid CSV quoting or multiline cell. One question per physical line is required.',NEAR_DUPLICATE:'Very similar question; review alongside row',SIMILARITY_LIMIT:'Near-duplicate scan skipped for banks larger than this number of questions:',TOO_LARGE:'Input exceeds the limit of 2 million characters.',
 allIssues:'All issues',onlyErrors:'Errors only',onlyWarnings:'Warnings only',noFiltered:'No issues match this filter.',jumpHelp:'Select an issue to highlight its source row.',formatLabel:'Detected format:',tsv:'TSV', 'csv-comma':'CSV (comma)', 'csv-semicolon':'CSV (semicolon)',unknown:'Unknown',
 variants:'4. Printable quiz variants',variantHelp:"Generate two reproducible versions with shuffled question order and balanced correct-answer positions. Student sheets never include the key. Keep each variant's matching key.",
 seedLabel:'Seed',generate:'Generate variants',chooseVariant:'Version',sheet:'Student sheet (TXT)',variantKey:'Variant answer key',variantGift:'Variant GIFT',print:'Print / PDF',variantName:'Variant',variantEmpty:'Run a successful audit, then generate variants.',variantDirty:'Generate variants for the current seed.',fileTooLarge:'File is larger than 8 MB.'
 },
 ru:{
 newQuestion:'Добавить вопрос',chooseQuestion:'№ вопроса',editQuestion:'Изменить вопрос',undo:'Отменить правку',saveSource:'Скачать исходник',
 editTitle:'Название (необязательно)',editPrompt:'Текст вопроса',markCorrect:'Введите 2–4 варианта ответа и отметьте правильный',
 studentPreview:'Как увидит студент',saveEdit:'Сохранить вопрос',cancelEdit:'Отмена',
 ONE_LINE:'Каждое поле должно занимать одну строку. В TSV уберите табуляцию внутри полей.',EDITOR_SOURCE:'Проверьте формат и исправьте ошибки в исходном тексте.',
 NO_TITLE_COLUMN:'В таблице нет столбца title. Очистите название или добавьте столбец title в исходный текст.',
 'moodle-gift':'Moodle GIFT',giftDemo:'Пример GIFT',inputMode:'Формат ввода',auto:'Авто',tables:'CSV / TSV',fileLabel:'Открыть файл GIFT, CSV или TSV',inputLabel:'Банк вопросов GIFT, CSV или TSV',filterLabel:'Фильтр замечаний',
 GIFT_CATEGORY:'Категории пока не сохраняются. Откройте одну категорию без директивы $CATEGORY.',
 GIFT_TITLE:'Укажите название в виде ::Название:: или уберите его.',
 GIFT_FORMAT:'Поддерживается только обычный текст. Проверьте содержимое перед удалением разметки.',
 GIFT_ESCAPE:'Неизвестная комбинация с обратной косой чертой. Проверьте исходный текст.',
 GIFT_STRUCTURE:'После вопроса нужны ответы в фигурных скобках. Между вопросами оставьте пустую строку.',
 GIFT_FEEDBACK:'Пояснения к ответам пока не поддерживаются. Сохраните исходный GIFT.',
 GIFT_TYPE:'Поддерживаются вопросы с одним верным ответом. Используйте знаки = и ~.',
 GIFT_COUNT:'Нужно от двух до четырёх вариантов ответа.',
 GIFT_KEY:'Отметьте ровно один верный ответ знаком =.',
 GIFT_EMPTY_OPTION:'После знака ответа нет текста.',

 tag:'Проверяйте банки заданий, экспортируйте GIFT, создавайте варианты контрольных.',source:'1. Создание и импорт заданий',help:'Вставьте текст или откройте GIFT, CSV или TSV. В GIFT разделяйте вопросы пустой строкой. Отметьте один верный ответ знаком = и ещё 1–3 варианта знаком ~. Для таблиц нужны столбцы question, A, B, C, D, correct. Название можно добавить в title.',
 demo:'Пример таблицы',template:'Шаблон TSV',csvTemplate:'Шаблон CSV',check:'Проверить',audit:'2. Отчёт о качестве',questions:'Вопросы',errors:'Ошибки',warnings:'Замечания',positions:'Позиции правильных ответов',output:'3. Экспорт GIFT для Moodle',
 giftHelp:'Исправьте все ошибки для экспорта. Проверьте замечания перед импортом.',gift:'Скачать GIFT',key:'Ключ ответов',report:'Отчёт JSON',privacy:'Локальная обработка · Без загрузки данных, аналитики и аккаунтов · Один правильный ответ · Лицензия MIT · Независимый проект.',
 sourceLink:'Исходный код и обратная связь',dirty:'Запустите проверку, чтобы обновить отчёт.',ok:'Проверка не выявила замечаний.',done:'Проверка завершена.',fileError:'Не удалось прочитать файл в UTF-8.',line:'Строка',bank:'Банк',
 EMPTY:'Нет данных.',HEADER:'Нет нужных заголовков или они повторяются. Нужны: question, A, B, C, D, correct.',COLUMNS:'Неверное количество столбцов.',QUESTION:'Нет текста вопроса.',OPTIONS:'Нужно не менее двух вариантов.',KEY:'Правильный ответ должен указывать на заполненный вариант A–D.',DUP_OPTION:'Повторяющиеся варианты ответа.',
 GAP:'Есть пустой вариант перед заполненным.',GIFT_RESERVED:'Ответ начинается с % или содержит ->; экспорт не поддерживается.',DUP_QUESTION:'Повтор вопроса; первая строка',DUP_TITLE:'Повтор названия; первая строка',NO_ROWS:'Нет строк с вопросами.',BIAS:'Возможный перекос правильных ответов в заданиях с четырьмя вариантами:',
 CSV_QUOTE:'Некорректные кавычки CSV или многострочная ячейка. Один вопрос должен занимать одну физическую строку.',NEAR_DUPLICATE:'Очень похожий вопрос; сравните со строкой',SIMILARITY_LIMIT:'Поиск похожих вопросов пропущен: банк превышает лимит по числу вопросов',TOO_LARGE:'Превышен лимит ввода: 2 млн символов.',
 allIssues:'Все замечания',onlyErrors:'Только ошибки',onlyWarnings:'Только предупреждения',noFiltered:'Нет замечаний этого типа.',jumpHelp:'Нажмите на замечание, чтобы выделить исходную строку.',formatLabel:'Распознанный формат:',tsv:'TSV', 'csv-comma':'CSV (запятая)', 'csv-semicolon':'CSV (точка с запятой)',unknown:'Не определён',
 variants:'4. Варианты контрольной для печати',variantHelp:'Сформируйте два воспроизводимых варианта с перемешанными вопросами и сбалансированными позициями правильных ответов. В листе для студентов нет ключа; сохраняйте соответствующий ключ каждого варианта.',
 seedLabel:'Код генерации',generate:'Создать варианты',chooseVariant:'Вариант',sheet:'Задания (TXT)',variantKey:'Ключ варианта',variantGift:'GIFT варианта',print:'Печать / PDF',variantName:'Вариант',variantEmpty:'Проверьте банк без ошибок и создайте варианты.',variantDirty:'Создайте варианты с текущим кодом генерации.',fileTooLarge:'Размер файла превышает 8 МБ.'
 }
};
const samples={
 en:[['question','A','B','C','D','correct','title'],['What does SQL stand for?','Structured Query Language','Simple Queue Logic','System Query List','Standard Quality Level','A','SQL'],['Which is a primary key?','A color','A unique row identifier','A file name','A comment','B','Keys'],['Which operation removes rows from a table?','SELECT','CREATE','DELETE','ORDER BY','C','Delete'],['Which model stores records in tables?','Graph','Document','Key-value','Relational','D','Model']],
 ru:[['question','A','B','C','D','correct','title'],['Что обозначает SQL?','Язык структурированных запросов','Графический редактор','Тип процессора','Протокол почты','A','SQL'],['Что такое первичный ключ?','Цвет таблицы','Уникальный идентификатор строки','Имя файла','Комментарий','B','Ключи'],['Какая команда удаляет строки таблицы?','SELECT','CREATE','DELETE','ORDER BY','C','Удаление'],['Какая модель хранит записи в таблицах?','Графовая','Документная','Ключ-значение','Реляционная','D','Модель']]
};
let lang='en',result=null,variants=null;
const t=k=>dictionaries[lang][k]||k;
const serialize=(rows,separator)=>rows.map(row=>row.map(cell=>separator==='\t'?cell:'"'+cell.replace(/"/g,'""')+'"').join(separator)).join('\n')+'\n';
function download(name,data,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function jumpToLine(line){
 if(!line)return;
 const index=result?.rows.findIndex(r=>r.line===line);
 if(index>=0){$('questionPicker').value=index+1;showSelection();}
 const text=$('input').value;const breaks=[...text.matchAll(/\r\n|\n|\r/g)];
 const start=line===1?0:(breaks[line-2]?.index||0)+(breaks[line-2]?.[0].length||0);
 const end=breaks[line-1]?.index??text.length;
 $('input').focus();$('input').setSelectionRange(start,end);$('input').scrollIntoView({block:'center'});
}
function canExport(){return !!result&&result.rows.length>0&&!result.issues.some(i=>i.level==='error');}
function renderIssues(){
 const list=$('issues');list.replaceChildren();if(!result)return;
 const filter=$('filter').value;const issues=result.issues.filter(i=>filter==='all'||i.level===filter);
 for(const i of issues){
  const d=document.createElement(i.line?'button':'div');d.className='issue '+i.level;
  d.textContent=`${i.line?t('line')+' '+i.line:t('bank')} · ${t(i.code)} ${i.detail}`;
  if(i.line){d.type='button';d.addEventListener('click',()=>jumpToLine(i.line));}
  list.append(d);
 }
 if(!result.issues.length){const p=document.createElement('p');p.className='notice';p.textContent=t('ok');list.append(p);}
 else if(!issues.length)list.textContent=t('noFiltered');
}
function selectedVariant(){return variants?.[$('variantSelect').value]||null;}
function heading(v){return t('variantName')+' '+v.label;}
function renderVariant(){
 const v=selectedVariant();$('generate').disabled=!canExport();$('variantSelect').disabled=!variants;
 for(const id of ['sheet','variantKey','variantGift','print'])$(id).disabled=!v;
 $('variantPreview').textContent=v?QuizBank.worksheet(v,heading(v)):(canExport()?t('variantDirty'):t('variantEmpty'));
}
function render(){
 renderEditorControls();
 $('total').textContent=result?.rows.length||0;
 $('errors').textContent=result?.issues.filter(i=>i.level==='error').length||0;
 $('warnings').textContent=result?.issues.filter(i=>i.level==='warning').length||0;
 $('format').textContent=result?t('formatLabel')+' '+t(result.format):'';
 const bars=$('bars');bars.replaceChildren();const sum=Object.values(result?.stats||{}).reduce((a,b)=>a+b,0);
 for(const l of ['A','B','C','D']){
  const n=result?.stats[l]||0,b=document.createElement('div'),label=document.createElement('span'),track=document.createElement('div'),fill=document.createElement('div'),num=document.createElement('span');
  b.className='bar';label.textContent=l;track.className='track';fill.className='fill';fill.style.width=`${sum?n/sum*100:0}%`;track.append(fill);num.textContent=n;b.append(label,track,num);bars.append(b);
 }
 renderIssues();
 const can=canExport();$('gift').disabled=$('key').disabled=!can;$('report').disabled=!result;
 $('preview').textContent=can?QuizBank.exportGift(result):'';$('status').textContent=t(result?'done':'dirty');
 renderVariant();
}
function check(){result=QuizBank.audit($('input').value,$('mode').value);variants=null;render();}
function dirty(){result=null;variants=null;render();}
$('lang').addEventListener('change',()=>{lang=$('lang').value;document.documentElement.lang=lang;document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));
 for(const id of ['file','input','filter'])$(id).setAttribute('aria-label',t(id+'Label'));
 render();});
function loadExample(gift) {
 resetEdits();
 const table=serialize(samples[lang],'\t');
 $('mode').value='auto';
 $('filter').value='all';
 $('input').value=gift?QuizBank.exportGift(QuizBank.audit(table)):table;
 check();
}
$('demo').addEventListener('click',()=>loadExample(false));
$('giftDemo').addEventListener('click',()=>loadExample(true));
$('mode').addEventListener('change',()=>{if($('input').value.trim())check();else dirty();});
$('template').addEventListener('click',()=>download('quiz-template.tsv',serialize(samples[lang],'\t'),'text/tab-separated-values;charset=utf-8'));
$('csvTemplate').addEventListener('click',()=>download('quiz-template.csv','\uFEFF'+serialize(samples[lang],';'),'text/csv;charset=utf-8'));
$('input').addEventListener('input',()=>{resetEdits();dirty();});$('check').addEventListener('click',check);$('filter').addEventListener('change',renderIssues);
$('file').addEventListener('change',async()=>{
 const f=$('file').files[0];if(!f)return;
 const revision=++inputRevision;
 if(f.size>8*1024*1024){$('status').textContent=t('fileTooLarge');$('file').value='';return;}
 try{
  const data=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
  if(revision!==inputRevision || $('editor').open)return;
  resetEdits();$('input').value=data;check();
 }
 catch(e){if(revision===inputRevision)$('status').textContent=t('fileError');}
 finally{$('file').value='';}
});
$('gift').addEventListener('click',()=>download('questions.gift.txt',QuizBank.exportGift(result)));
$('key').addEventListener('click',()=>download('answer-key.txt',QuizBank.answerKey(result)));
$('report').addEventListener('click',()=>download('audit.json',JSON.stringify(result,null,2)+'\n','application/json'));
$('seed').addEventListener('input',()=>{variants=null;renderVariant();});
$('generate').addEventListener('click',()=>{
 const seed=$('seed').value.trim()||'2027';variants={A:QuizBank.variant(result,seed,'A'),B:QuizBank.variant(result,seed,'B')};renderVariant();
});
$('variantSelect').addEventListener('change',renderVariant);
$('sheet').addEventListener('click',()=>{const v=selectedVariant();download('quiz-'+v.label+'.txt',QuizBank.worksheet(v,heading(v)));});
$('variantKey').addEventListener('click',()=>{const v=selectedVariant();download('key-'+v.label+'.txt',heading(v)+'\n\n'+QuizBank.answerKey(v));});
$('variantGift').addEventListener('click',()=>{const v=selectedVariant();download('quiz-'+v.label+'.gift.txt',QuizBank.exportGift(v));});
$('print').addEventListener('click',()=>{if(selectedVariant())window.print();});

const editHistory=[];
const choiceLetters=['A','B','C','D'];
let editIndex=null,inputRevision=0;
function resetEdits(){
 inputRevision++;
 editHistory.length=0;
 $('questionPicker').value=1;
}
function showSelection(){
 const i=$('questionPicker').valueAsNumber-1;
 const row=result?.rows[i];
 $('editQuestion').disabled=!row;
 $('selection').textContent=row?t('line')+' '+row.line+' · '+row.question.slice(0,120):'';
}
function renderEditorControls(){
 const count=result?.rows.length||0;
 const picker=$('questionPicker');
 picker.disabled=!count;
 picker.max=Math.max(1,count);
 if(!count || picker.valueAsNumber>count)picker.value=1;
 showSelection();
 $('newQuestion').disabled=!!$('input').value.trim() && (!result ||
   result.issues.some(i=>i.level==='error' && i.code!=='NO_ROWS'));
 $('undo').disabled=!editHistory.length;
 $('saveSource').disabled=!canExport();
}
function readDraft(){
 return {question:$('editPrompt').value,title:$('editTitle').value,
  answers:choiceLetters.map(l=>$('option'+l).value),correct:$('editForm').elements.correct.value};
}
function previewDraft(){
 const draft=readDraft();
 const lines=draft.answers.map((v,i)=>v.trim()?choiceLetters[i]+') '+v.trim():'').filter(Boolean);
 $('studentPreview').textContent=[draft.question.trim(),...lines].join('\n');
 $('editorError').textContent='';
}
function openEditor(index){
 const row=index===null?null:result.rows[index];
 inputRevision++;
 editIndex=index;
 $('editorHeading').textContent=row?t('editQuestion')+' · '+(index+1):t('newQuestion');
 $('editTitle').value=row?.title||'';
 $('editPrompt').value=row?.question||'';
 for(const l of choiceLetters)$('option'+l).value=row?.options.find(o=>o.letter===l)?.text||'';
 // RadioNodeList.value cannot clear an existing choice when no value matches.
 for(const radio of $('editForm').elements.correct)radio.checked=radio.value===row?.correct;
 previewDraft();
 $('editor').showModal();
}
$('newQuestion').addEventListener('click',()=>openEditor(null));
$('editQuestion').addEventListener('click',()=>openEditor($('questionPicker').valueAsNumber-1));
$('questionPicker').addEventListener('input',showSelection);
$('editForm').addEventListener('input',previewDraft);
$('cancelEdit').addEventListener('click',()=>$('editor').close());
$('editForm').addEventListener('submit',event=>{
 event.preventDefault();
 const raw=$('input').value,mode=$('mode').value;
 const out=QuizBank.editQuestion(raw,mode,editIndex,readDraft());
 if(out.error){$('editorError').textContent=t(out.error);return;}
 editHistory.push({raw,mode,number:$('questionPicker').value});
 if(editHistory.length>10)editHistory.shift();
 inputRevision++;
 $('input').value=out.source;
 $('questionPicker').value=editIndex===null?out.result.rows.length:editIndex+1;
 result=out.result;variants=null;
 $('editor').close();
 render();
});
$('undo').addEventListener('click',()=>{
 const previous=editHistory.pop();
 if(!previous)return;
 inputRevision++;
 $('input').value=previous.raw;
 $('mode').value=previous.mode;
 $('questionPicker').value=previous.number;
 if(previous.raw.trim())check();else dirty();
});
$('saveSource').addEventListener('click',()=>{
 const suffix=result.format==='moodle-gift'?'gift.txt':result.format==='tsv'?'tsv':'csv';
 download('bank.'+suffix,$('input').value);
});
render();
