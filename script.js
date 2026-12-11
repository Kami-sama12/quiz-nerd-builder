const STORAGE_RESULTS='quizNerdResults', STORAGE_QUESTIONS='quizNerdQuestions', STORAGE_LAST_RESULT='quizNerdLastResult', QUESTIONS_PER_GAME=10;

let defaultQuestions=[];

const sampleResults=[
{name:'Alex',birthYear:1984,age:42,score:12.5,directCorrectCount:5,answersCount:10,gameTime:142},
{name:'Luca',birthYear:1985,age:41,score:10,directCorrectCount:3,answersCount:10,gameTime:95},
{name:'Paolo',birthYear:1986,age:40,score:13,directCorrectCount:5,answersCount:10,gameTime:178},
{name:'Simone',birthYear:1987,age:39,score:8.5,directCorrectCount:3,answersCount:10,gameTime:110},
{name:'Nico',birthYear:1988,age:38,score:15.5,directCorrectCount:7,answersCount:10,gameTime:201},
{name:'Elia',birthYear:1989,age:37,score:11.5,directCorrectCount:5,answersCount:10,gameTime:133},
{name:'Marco',birthYear:1990,age:36,score:12,directCorrectCount:5,answersCount:10,gameTime:156},
{name:'Giulio',birthYear:1991,age:35,score:9.5,directCorrectCount:3,answersCount:10,gameTime:87},
{name:'Pietro',birthYear:1992,age:34,score:20,directCorrectCount:10,answersCount:10,gameTime:245},
{name:'Francesco',birthYear:1993,age:33,score:11,directCorrectCount:3,answersCount:10,gameTime:119},
{name:'Davide',birthYear:1994,age:32,score:12.5,directCorrectCount:5,answersCount:10,gameTime:164},
{name:'Carlo',birthYear:1995,age:31,score:14,directCorrectCount:5,answersCount:10,gameTime:188},
{name:'Simone',birthYear:1996,age:30,score:6.5,directCorrectCount:3,answersCount:10,gameTime:72},
{name:'Artan',birthYear:1997,age:29,score:13.5,directCorrectCount:5,answersCount:10,gameTime:172},
{name:'Tommaso',birthYear:1998,age:28,score:10.5,directCorrectCount:3,answersCount:10,gameTime:127},
{name:'Valentino',birthYear:1999,age:27,score:14,directCorrectCount:6,answersCount:10,gameTime:190},
{name:'Federico',birthYear:2000,age:26,score:15,directCorrectCount:3,answersCount:10,gameTime:175},
{name:'Nando',birthYear:2001,age:25,score:9,directCorrectCount:3,answersCount:10,gameTime:108},
{name:'Riccardo',birthYear:2002,age:24,score:13,directCorrectCount:5,answersCount:10,gameTime:165},
{name:'Emanuele',birthYear:2010,age:16,score:8,directCorrectCount:2,answersCount:10,gameTime:99}
];

const E={
  langToggle:document.getElementById('langToggle'),
  tabButtons:[...document.querySelectorAll('.tab-btn')],
  builderScreen:document.getElementById('builderScreen'),
  playScreen:document.getElementById('playScreen'),
  questionForm:document.getElementById('questionForm'),
  qCategory:document.getElementById('qCategory'),
  qText:document.getElementById('qText'),
  qCorrectIndex:document.getElementById('qCorrectIndex'),
  qChoice0:document.getElementById('qChoice0'),
  qChoice1:document.getElementById('qChoice1'),
  qChoice2:document.getElementById('qChoice2'),
  qChoice3:document.getElementById('qChoice3'),
  questionList:document.getElementById('questionList'),
  totalQuestions:document.getElementById('totalQuestions'),
  totalCategories:document.getElementById('totalCategories'),
  builderNotice:document.getElementById('builderNotice'),
  saveQuestionBtn:document.getElementById('saveQuestionBtn'),
  cancelEditBtn:document.getElementById('cancelEditBtn'),
  exportBtn:document.getElementById('exportBtn'),
  importBtn:document.getElementById('importBtn'),
  seedBtn:document.getElementById('seedBtn'),
  clearResultsBtn:document.getElementById('clearResultsBtn'),

  startBlock:document.getElementById('startBlock'),
  gameBlock:document.getElementById('gameBlock'),
  resultsBlock:document.getElementById('resultsBlock'),
  startForm:document.getElementById('startForm'),
  playerName:document.getElementById('playerName'),
  birthYear:document.getElementById('birthYear'),
  hudName:document.getElementById('hudName'),
  hudAge:document.getElementById('hudAge'),
  hudProgress:document.getElementById('hudProgress'),
  hudScore:document.getElementById('hudScore'),
  categoryStage:document.getElementById('categoryStage'),
  categoryButtons:document.getElementById('categoryButtons'),
  questionStage:document.getElementById('questionStage'),
  questionCategory:document.getElementById('questionCategory'),
  questionValue:document.getElementById('questionValue'),
  questionText:document.getElementById('questionText'),
  curtainWrap:document.getElementById('curtainWrap'),
  choiceButtons:document.getElementById('choiceButtons'),
  feedback:document.getElementById('feedback'),
  btnDirectCorrect:document.getElementById('btnDirectCorrect'),
  btnDirectWrong:document.getElementById('btnDirectWrong'),
  btnShowChoices:document.getElementById('btnShowChoices'),
  btnNextTurn:document.getElementById('btnNextTurn'),
  percentileText:document.getElementById('percentileText'),
  finalScore:document.getElementById('finalScore'),
  finalAge:document.getElementById('finalAge'),
  finalAnswered:document.getElementById('finalAnswered'),
  finalTime:document.getElementById('finalTime'),
  scatterChart:document.getElementById('scatterChart'),
  playAgainBtn:document.getElementById('playAgainBtn'),
  claimPrizeBtn:document.getElementById('claimPrizeBtn'),
  prizeResult:document.getElementById('prizeResult'),
  builderTab:document.getElementById('builderTab'),
  mainNav:document.getElementById('mainNav'),
  liveTimer:document.getElementById('liveTimer'),
  leaderboardBody:document.getElementById('leaderboardBody')
};

let questions=[],currentPlayer=null,usedQuestions=new Set(),currentQuestion=null,currentPair=[],currentValue=2,editingId=null,timerInterval=null,accumulatedTime=0,tickStart=null,lang='it';

// --- Admin auth -------------------------------------------------------------
// The admin token is never hardcoded. It is entered once after the admin
// unlock and kept only in sessionStorage. Admin write APIs send it as a
// Bearer token; the public score-save endpoint does not need it.
const ADMIN_TOKEN_KEY='quizNerdAdminToken';
function adminToken(){return sessionStorage.getItem(ADMIN_TOKEN_KEY)||''}
function promptAdminToken(){
  const t=prompt('Token admin (ADMIN_TOKEN del server):','');
  if(t)sessionStorage.setItem(ADMIN_TOKEN_KEY,t.trim());
  return adminToken();
}
function adminHeaders(extra){
  const h=Object.assign({},extra||{});
  const t=adminToken();
  if(t)h['Authorization']='Bearer '+t;
  return h;
}
function t(s){const m={'Gioca al quiz':'Play quiz','Risultato finale':'Final result','Prossimo turno':'Next turn','Vedi risultati 🏁':'See results 🏁','Risposta sbagliata: 0 punti.':'Wrong answer: 0 points.','Risposta diretta esatta: +2 punti.':'Direct correct: +2 points.','Gioca ancora':'Play again','corretta: ':'correct: ','Modifica':'Edit'};return lang==='en'&&m[s]?m[s]:s}
function qv(q,f){
  if(lang==='en'){
    const def=defaultQuestions.find(d=>d.id===q.id||d.text===q.text);
    if(def){
      const en=def[f+'En'];
      if(f==='choices'&&Array.isArray(en)&&en.length)return en;
      if(f!=='choices'&&en)return en;
    }
    const en=q[f+'En'];
    if(f==='choices'&&Array.isArray(en)&&en.length)return en;
    if(f!=='choices'&&en)return en;
  }
  return q[f]
}

async function loadQuestions(){
  try{
    const res=await fetch('/api/questions');
    if(res.ok){
      const p=await res.json();
      if(Array.isArray(p)&&p.length)return p;
    }
  }catch{}
  try{
    const p=JSON.parse(localStorage.getItem(STORAGE_QUESTIONS)||'null');
    if(Array.isArray(p)&&p.length)return p;
  }catch{}
  return structuredClone(defaultQuestions);
}
async function saveQuestions(){
  localStorage.setItem(STORAGE_QUESTIONS,JSON.stringify(questions));
  try{await fetch('/api/questions',{method:'POST',headers:adminHeaders({'Content-Type':'application/json'}),body:JSON.stringify(questions)})}catch{}
}
async function loadResults(){
  const local=JSON.parse(localStorage.getItem(STORAGE_RESULTS)||'null');
  if(Array.isArray(local)&&local.length)return local;
  try{
    const res=await fetch('/api/results');
    if(res.ok){
      const r=await res.json();
      if(Array.isArray(r)){
        if(r.length)localStorage.setItem(STORAGE_RESULTS,JSON.stringify(r));
        return r;
      }
    }
  }catch{}
  try{return JSON.parse(localStorage.getItem(STORAGE_RESULTS)||'[]')}catch{return[]}
}
async function saveResults(arr){
  localStorage.setItem(STORAGE_RESULTS,JSON.stringify(arr));
}
async function updateAdminResults(){
  const tbody=document.getElementById('adminResultsTableBody');
  if(!tbody)return;
  tbody.innerHTML='';
  const results=(await loadResults()).sort((a,b)=>b.playedAt-a.playedAt);
  if(results.length===0){
    tbody.innerHTML='<tr><td colspan="8" style="text-align:center;color:var(--muted)">Nessun risultato salvato.</td></tr>';
    return;
  }
  results.forEach(r=>{
    const tr=document.createElement('tr');
    const dateStr=r.playedAt?new Date(r.playedAt).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'}):'-';
    const correctVal=typeof r.correctCount==='number'?r.correctCount:(typeof r.score==='number'?Math.min(r.answersCount||10,Math.ceil(r.score/1.5)):'-');
    const gt=r.gameTime||0;
    const timeStr=gt>=60?`${Math.floor(gt/60)}m ${gt%60}s`:gt+'s';
    tr.innerHTML=`
      <td><strong>${escapeHtml(r.name)}</strong></td>
      <td>${r.age}</td>
      <td class="editable-score" data-rid="${escapeHtml(r.id)}">${Number(r.score).toFixed(1)}</td>
      <td>${correctVal}/${r.answersCount||10}</td>
      <td style="color:var(--muted)">${timeStr}</td>
      <td style="color:var(--muted)">${dateStr}</td>
      <td>
        <button class="btn btn-edit-row" style="min-height:30px; padding:4px 8px; font-size:0.8rem; margin:0 4px 0 0;" type="button">Edit</button>
        <button class="btn btn-danger btn-delete-row" style="min-height:30px; padding:4px 8px; font-size:0.8rem; margin:0;" type="button">Canc</button>
      </td>
    `;
    tr.querySelector('.btn-edit-row').onclick=()=>{
      const newScore=prompt('Nuovo punteggio per '+r.name+':', r.score);
      if(newScore!==null&&!isNaN(parseFloat(newScore))){
        quickEditResult(r.id,'score',parseFloat(newScore));
      }
    };
    tr.querySelector('.btn-delete-row').onclick=()=>deleteResult(r.id);
    tbody.appendChild(tr);
  });
  renderQuestionAssoc();
}
async function deleteResult(id){
  if(!confirm("Vuoi eliminare definitivamente questo risultato?"))return;
  const filtered=(await loadResults()).filter(r=>r.id!==id);
  localStorage.setItem(STORAGE_RESULTS,JSON.stringify(filtered));
  updateAdminResults();
  try{
    await fetch('/api/results/delete',{
      method:'POST',
      headers:adminHeaders({'Content-Type':'application/json'}),
      body:JSON.stringify({id})
    });
  }catch(err){
    console.error("Failed to delete result on server:", err);
  }
}
async function updateResultInPlace(id,updates){
  const all=await loadResults();
  const idx=all.findIndex(r=>r.id===id);
  if(idx===-1)return;
  Object.assign(all[idx],updates);
  localStorage.setItem(STORAGE_RESULTS,JSON.stringify(all));
  updateAdminResults();
  try{
    await fetch('/api/results/seed',{
      method:'POST',
      headers:adminHeaders({'Content-Type':'application/json'}),
      body:JSON.stringify(all)
    });
  }catch(err){
    console.error("Failed to sync updated result to server:", err);
  }
}
async function quickEditResult(id,field,value){
  await updateResultInPlace(id,{[field]:value});
}
function renderQuestionAssoc(){
  const el=document.getElementById('assocQuestionsBody');
  if(!el)return;
  const assocEl=document.getElementById('assocQuestionsContent');
  if(!assocEl)return;
  if(!questions.length){
    el.innerHTML='<p class="muted">Carica le domande prima di associarle.</p>';
    return;
  }
  loadResults().then(all=>{
    const incomplete=all.filter(r=>!Array.isArray(r.answeredIds)||r.answeredIds.length===0);
    if(!incomplete.length){
      el.innerHTML='<p class="muted">Tutti i risultati hanno le domande registrate.</p>';
      return;
    }
    assocEl.classList.remove('hidden');
    const assocBtnEl=document.getElementById('toggleAssocBtn');
    if(assocBtnEl)assocBtnEl.textContent='Nascondi ▲';
    let html='';
    incomplete.forEach(r=>{
      const maxSelect=r.answersCount||QUESTIONS_PER_GAME;
      html+=`
        <div class="box" style="margin-bottom:10px;padding:14px" data-rid="${escapeHtml(r.id)}" data-max="${maxSelect}">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <strong>${escapeHtml(r.name)}</strong>
            <span class="chip">Età: ${r.age}</span>
            <span class="chip">Punti: ${Number(r.score).toFixed(1)}</span>
            <span class="chip">Risposte: ${r.answersCount||QUESTIONS_PER_GAME}</span>
            <span class="chip" style="background:var(--ocean);color:#fff">Selezionate: <span class="assoc-count">0</span>/${maxSelect}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:240px;overflow-y:auto;padding:6px 0">
      `;
      questions.forEach((q,i)=>{
        html+=`
          <label style="display:flex;align-items:center;gap:6px;font-size:0.85rem;cursor:pointer;padding:3px 6px;border-radius:6px;background:color-mix(in srgb,var(--panel) 60%,transparent)">
            <input type="checkbox" class="assoc-cb" value="${escapeHtml(String(q.id))}" />
            <span>#${i+1} ${escapeHtml(qv(q,'category'))}: ${escapeHtml(qv(q,'text')).substring(0,50)}</span>
          </label>
        `;
      });
      html+=`
          </div>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button class="btn btn-primary assoc-save-btn" style="min-height:30px;padding:4px 12px;font-size:0.85rem" type="button">Salva</button>
            <span class="assoc-msg" style="color:var(--muted);font-size:0.85rem;align-self:center"></span>
          </div>
        </div>
      `;
    });
    el.innerHTML=html;
    el.querySelectorAll('.assoc-cb').forEach(cb=>{
      cb.addEventListener('change',()=>{
        const box=cb.closest('.box');
        if(!box)return;
        const count=box.querySelectorAll('.assoc-cb:checked').length;
        const span=box.querySelector('.assoc-count');
        if(span)span.textContent=count;
        const msg=box.querySelector('.assoc-msg');
        if(msg)msg.textContent='';
      });
    });
    el.querySelectorAll('.assoc-save-btn').forEach(btn=>{
      btn.addEventListener('click',async()=>{
        const box=btn.closest('.box');
        if(!box)return;
        const rid=box.dataset.rid;
        const max=parseInt(box.dataset.max,10);
        const checked=box.querySelectorAll('.assoc-cb:checked');
        const ids=[...checked].map(cb=>{const n=Number(cb.value);return isNaN(n)?cb.value:n});
        const msg=box.querySelector('.assoc-msg');
        if(ids.length!==max){
          if(msg)msg.textContent=`Seleziona esattamente ${max} domande (${ids.length} selezionate).`;
          return;
        }
        await updateResultInPlace(rid,{answeredIds:ids});
        if(msg)msg.textContent='Salvato!';
        btn.disabled=true;
      });
    });
  });
}
async function saveResult(r){
  const a=await loadResults();
  a.push(r);
  localStorage.setItem(STORAGE_RESULTS,JSON.stringify(a));
  updateAdminResults();
  try{
    await fetch('/api/results',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(r)
    });
  }catch(err){
    console.error("Failed to sync result to server:", err);
  }
}
function escapeHtml(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function percentile(scores,val){if(!scores.length)return 100;let c=0;for(const s of scores)c+=(s<val?1:0)+(s===val?0.5:0);return c/scores.length*100}
function switchTab(id){[E.builderScreen,E.playScreen].forEach(x=>x.classList.remove('active'));document.getElementById(id).classList.add('active');E.tabButtons.forEach(b=>b.classList.toggle('active',b.dataset.tab===id))}
function normalizeId(v,i){return (typeof v==='number'||typeof v==='string')?v:`q-${Date.now()}-${i}`}
function getCorrectCount(r){return typeof r.correctCount==='number'?r.correctCount:Math.min(r.answersCount||10,Math.ceil((Number(r.score)||0)/1.5))}
function rankResults(results){
  return [...results].sort((a,b)=>{
    const sa=Number(a.score)||0,sb=Number(b.score)||0;
    if(sa!==sb)return sb-sa;
    const ca=getCorrectCount(a),cb=getCorrectCount(b);
    if(ca!==cb)return cb-ca;
    const aa=a.age||999,ab=b.age||999;
    if(aa!==ab)return aa-ab;
    return (a.gameTime||999999)-(b.gameTime||999999);
  });
}
function renderLeaderboard(results,currentId){
  const sorted=rankResults(results);
  const el=E.leaderboardBody;
  el.innerHTML='';
  sorted.forEach((r,i)=>{
    const rank=i+1;
    const tr=document.createElement('tr');
    const isCurrent=r.id===currentId;
    const t=r.gameTime||0;
    const timeStr=t>=60?`${Math.floor(t/60)}m ${t%60}s`:t+'s';
    tr.innerHTML=`
      <td>${rank<=3?['🥇','🥈','🥉'][rank-1]:'#'+rank}</td>
      <td>${escapeHtml(r.name)}${isCurrent?' ★':''}</td>
      <td>${Number(r.score).toFixed(1)}</td>
      <td>${getCorrectCount(r)}/${r.answersCount||10}</td>
      <td>${r.age||'-'}</td>
      <td>${timeStr}</td>
    `;
    if(rank<=3){
      const podiumColors=['var(--gold)','#c0c0c0','var(--sunset)'];
      tr.style.borderLeft='5px solid '+podiumColors[rank-1];
      tr.style.background='linear-gradient(135deg,color-mix(in srgb,'+podiumColors[rank-1]+' 10%,var(--panel)),var(--panel))';
    }
    if(isCurrent){tr.style.outline='2px solid var(--gold)';tr.style.outlineOffset='-2px';tr.style.borderRadius='8px';tr.style.borderLeft=tr.style.borderLeft||'5px solid var(--gold)'}
    el.appendChild(tr);
  });
}
function updateBuilder(){
  E.totalQuestions.textContent=questions.length;
  E.totalCategories.textContent=new Set(questions.map(q=>qv(q,'category').trim().toLowerCase())).size;
  E.questionList.innerHTML='';
  questions.forEach((q,i)=>{
    const d=document.createElement('div');
    d.className='qitem';
    d.innerHTML=`
      <div class="meta">
        <span class="chip">#${i+1}</span>
        <span class="chip">${escapeHtml(qv(q,'category'))}</span>
        <span class="chip chip-select">${t('corretta: ')}<select class="correct-select" data-cid="${q.id}">${qv(q,'choices').map((c,ci)=>`<option value="${ci+1}"${ci+1===q.correctIndex?' selected':''}>${ci+1}. ${escapeHtml(c.length>20?c.slice(0,20)+'…':c)}</option>`).join('')}</select></span>
      </div>
      <strong>${escapeHtml(qv(q,'text'))}</strong>
      <div class="muted">1. ${escapeHtml(qv(q,'choices')[0])} · 2. ${escapeHtml(qv(q,'choices')[1])} · 3. ${escapeHtml(qv(q,'choices')[2])} · 4. ${escapeHtml(qv(q,'choices')[3])}</div>
      <div class="qactions"><button class="btn" type="button" data-edit="${q.id}">${t('Modifica')}</button></div>
    `;
    d.querySelector('[data-edit]').onclick=()=>editQuestion(q.id);
    d.querySelector('.correct-select').onchange=e=>{
      const newIdx=Number(e.target.value);
      const qi=questions.findIndex(x=>x.id===q.id);
      if(qi>-1){questions[qi].correctIndex=newIdx;saveQuestions();}
    };
    E.questionList.appendChild(d);
  });
  saveQuestions();
  renderQuestionAssoc();
  E.builderNotice.textContent=questions.length>=20?`Pronto: ${questions.length} domande.`:`Aggiungi altre ${20-questions.length} domande per una partita completa.`;
}

function fillForm(q){
  E.qCategory.value=q.category;
  E.qText.value=q.text;
  E.qCorrectIndex.value=q.correctIndex;
  [E.qChoice0,E.qChoice1,E.qChoice2,E.qChoice3].forEach((el,i)=>el.value=q.choices[i]);
}
function resetForm(){
  editingId=null;
  E.questionForm.reset();
  E.saveQuestionBtn.textContent='Aggiungi domanda';
  E.cancelEditBtn.classList.add('hidden');
}
function editQuestion(id){
  const q=questions.find(x=>x.id===id);
  if(!q)return;
  editingId=id;
  fillForm(q);
  E.saveQuestionBtn.textContent='Salva modifica';
  E.cancelEditBtn.classList.remove('hidden');
  E.builderNotice.textContent=`Modifica in corso: ${q.category}.`;
  window.scrollTo({top:0,behavior:'smooth'});
}

function importJSON(){
  const input=document.createElement('input');
  input.type='file';
  input.accept='.json,application/json';
  input.onchange=async()=>{
    const f=input.files&&input.files[0];
    if(!f)return;
    try{
      const data=JSON.parse(await f.text());
      const list=Array.isArray(data)?data:(Array.isArray(data.questions)?data.questions:(Array.isArray(data.quizQuestions)?data.quizQuestions:null));
      if(!list||!list.length)throw new Error('Formato non valido');
      const norm=list.map((q,i)=>({
        id:normalizeId(q.id,i),
        category:String(q.category||'').trim(),
        text:String(q.text||q.question||'').trim(),
        categoryEn:q.categoryEn||'',
        textEn:q.textEn||'',
        choices:(Array.isArray(q.choices)?q.choices:(Array.isArray(q.answers)?q.answers:[])).slice(0,4).map(v=>String(v)),
        choicesEn:Array.isArray(q.choicesEn)?q.choicesEn.slice(0,4).map(v=>String(v)):[],
        correctIndex:Number(q.correctIndex??q.correct??1)
      })).filter(q=>q.category&&q.text&&q.choices.length===4&&q.choices.every(Boolean)&&[1,2,3,4].includes(q.correctIndex));
      if(!norm.length)throw new Error('Nessuna domanda valida');
      questions=norm;
      updateBuilder();
      resetForm();
      E.builderNotice.textContent=`Importate ${questions.length} domande.`;
    }catch(err){
      alert('Import fallito: '+err.message);
    }
  };
  input.click();
}

async function seedResults(){
  localStorage.removeItem(STORAGE_RESULTS);
  const arr = sampleResults.map((r,i)=>{
    const remainder = r.score - r.directCorrectCount * 2;
    const choiceCorrect = remainder > 0 ? Math.round(remainder / 1.25) : 0;
    const correctCount = Math.min(r.answersCount || 10, r.directCorrectCount + choiceCorrect);
    return {
      ...r,
      correctCount,
      id:`seed-${i}`,
      playedAt:Date.now()-((sampleResults.length-i)*86400000)
    };
  });
  localStorage.setItem(STORAGE_RESULTS,JSON.stringify(arr));
  updateAdminResults();
  try {
    await fetch('/api/results/seed', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(arr)
    });
  } catch(err) {
    console.error("Failed to seed results to server:", err);
  }
}

function renderQuestion(){
  startTimer();
  E.categoryStage.classList.add('hidden');
  E.questionStage.classList.remove('hidden');
  E.questionCategory.textContent=qv(currentQuestion,'category');
  E.questionText.textContent=qv(currentQuestion,'text');
  E.choiceButtons.innerHTML='';
  qv(currentQuestion,'choices').forEach((c,i)=>{
    const b=document.createElement('button');
    b.className='btn choice';
    b.textContent=c;
    b.disabled=true;
    b.onclick=()=>selectChoice(i);
    E.choiceButtons.appendChild(b);
  });
}
function enableChoices(){[...E.choiceButtons.children].forEach(b=>b.disabled=false)}
function disableChoices(){[...E.choiceButtons.children].forEach(b=>b.disabled=true)}
function reveal(){E.curtainWrap.classList.add('revealed')}
function resetQuestionUi(){
  currentValue=2;
  E.questionValue.textContent='2.0';
  E.feedback.textContent='';
  E.curtainWrap.classList.remove('revealed');
  E.btnNextTurn.classList.add('hidden');
  E.btnDirectCorrect.disabled=false;
  E.btnDirectWrong.disabled=false;
  E.btnShowChoices.disabled=false;
  E.choiceButtons.innerHTML='';
}

function available(){return questions.filter(q=>!usedQuestions.has(q.id))}
function pickPair(){
  const avail=shuffle(available());
  if(avail.length<2)return null;
  const first=avail[0];
  const second=avail.find(q=>qv(q,'category').trim().toLowerCase()!==qv(first,'category').trim().toLowerCase());
  return second?[first,second]:null;
}
function startTurn(){
  if(currentPlayer.answersCount>=QUESTIONS_PER_GAME)return endGame();
  const pair=pickPair();
  if(!pair)return endGame();
  currentPair=pair;
  currentQuestion=null;
  resetQuestionUi();
  renderCategories();
  updateHud();
}
function renderCategories(){
  E.categoryStage.classList.remove('hidden');
  E.questionStage.classList.add('hidden');
  E.categoryButtons.innerHTML='';
  currentPair.forEach(q=>{
    const b=document.createElement('button');
    b.className='btn';
    b.textContent=qv(q,'category');
    b.onclick=()=>chooseCategory(q.id);
    E.categoryButtons.appendChild(b);
  });
}
function chooseCategory(id){
  currentQuestion=currentPair.find(q=>q.id===id);
  currentPair.forEach(q=>usedQuestions.add(q.id));
  renderQuestion();
}
function endQuestion(points,msg,direct=false){
  currentPlayer.score+=points;
  if(direct)currentPlayer.directCorrectCount++;
  if(points>0)currentPlayer.correctCount++;
  currentPlayer.answersCount++;
  currentPlayer.answeredIds.push(currentQuestion.id);
  E.feedback.textContent=msg;
  updateHud();
  const isLast=currentPlayer.answersCount>=QUESTIONS_PER_GAME;
  E.btnNextTurn.textContent=isLast?(lang==='en'?'See results 🏁':'Vedi risultati 🏁'):(lang==='en'?'Next turn':'Prossimo turno');
  E.btnNextTurn.classList.remove('hidden');
  E.btnDirectCorrect.disabled=true;
  E.btnDirectWrong.disabled=true;
  E.btnShowChoices.disabled=true;
  disableChoices();
  pauseTimer();
}
function selectChoice(i){
  disableChoices();
  reveal();
  currentQuestion.choices.forEach((_,idx)=>{
    const btn=E.choiceButtons.children[idx];
    if(idx===currentQuestion.correctIndex-1)btn.classList.add('correct');
    if(idx===i&&idx!==currentQuestion.correctIndex-1)btn.classList.add('wrong');
  });
  if(i===currentQuestion.correctIndex-1)endQuestion(currentValue,(lang==='en'?'Correct answer: +':'Risposta corretta: +')+currentValue.toFixed(1)+(lang==='en'?' pts.':' punti.'));
  else endQuestion(0,lang==='en'?'Wrong answer: 0 points.':'Risposta sbagliata: 0 punti.');
}
function buildCurrentResult(){
  return{
    id:crypto.randomUUID(),
    name:currentPlayer.name,
    birthYear:currentPlayer.birthYear,
    age:currentPlayer.age,
    score:Number(currentPlayer.score.toFixed(1)),
    directCorrectCount:currentPlayer.directCorrectCount,
    correctCount:currentPlayer.correctCount,
    answersCount:currentPlayer.answersCount,
    answeredIds:currentPlayer.answeredIds,
    gameTime:activeSeconds(),
    playedAt:Date.now()
  };
}
let _chartData=null;
function renderScatterChart(results,currentResult){
  _chartData={results,currentResult};
  const canvas=E.scatterChart;
  const wrap=canvas.parentElement;
  const dpr=window.devicePixelRatio||1;
  const W=wrap.clientWidth||600;
  const H=340;
  canvas.width=W*dpr;
  canvas.height=H*dpr;
  canvas.style.width=W+'px';
  canvas.style.height=H+'px';
  const ctx=canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  const cs=getComputedStyle(document.documentElement);
  const cText=cs.getPropertyValue('--text').trim();
  const cMuted=cs.getPropertyValue('--muted').trim();
  const cBorder=cs.getPropertyValue('--border').trim();
  const cPrimary=cs.getPropertyValue('--primary').trim();
  const cGold=cs.getPropertyValue('--gold').trim();
  const ml=54,mr=28,mt=28,mb=52;
  const cw=W-ml-mr;
  const ch=H-mt-mb;
  const ages=results.map(r=>r.age);
  const minAge=Math.max(0,Math.min(...ages)-3);
  const maxAge=Math.max(...ages)+3;
  const minScore=0,maxScore=20;
  const xS=age=>ml+(age-minAge)/(maxAge-minAge)*cw;
  const yS=score=>mt+ch-(score-minScore)/(maxScore-minScore)*ch;
  ctx.clearRect(0,0,W,H);
  ctx.font='11px system-ui';
  // Y grid + ticks
  [0,4,8,12,16,20].forEach(v=>{
    const y=yS(v);
    ctx.strokeStyle=cBorder;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(ml,y);ctx.lineTo(ml+cw,y);ctx.stroke();
    ctx.fillStyle=cMuted;ctx.textAlign='right';ctx.textBaseline='middle';
    ctx.fillText(v,ml-8,y);
  });
  // X grid + ticks
  const range=maxAge-minAge;
  const step=range>40?10:range>20?5:range>10?3:2;
  const firstTick=Math.ceil((minAge+1)/step)*step;
  ctx.textBaseline='top';ctx.textAlign='center';
  for(let a=firstTick;a<maxAge;a+=step){
    const x=xS(a);
    ctx.strokeStyle=cBorder;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,mt);ctx.lineTo(x,mt+ch);ctx.stroke();
    ctx.fillStyle=cMuted;
    ctx.fillText(a,x,mt+ch+8);
  }
  // Axes
  ctx.strokeStyle=cMuted;ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(ml,mt);ctx.lineTo(ml,mt+ch);ctx.lineTo(ml+cw,mt+ch);ctx.stroke();
  // Axis labels
  ctx.fillStyle=cText;ctx.font='bold 12px system-ui';
  ctx.textAlign='center';ctx.textBaseline='bottom';
  ctx.fillText('Età',ml+cw/2,H-2);
  ctx.save();ctx.translate(13,mt+ch/2);ctx.rotate(-Math.PI/2);
  ctx.textBaseline='top';ctx.fillText('Punteggio',0,0);ctx.restore();
  // Separate into groups
  const others=results.filter(r=>r.id!==currentResult.id&&r.age!==currentResult.age);
  const sameAge=results.filter(r=>r.id!==currentResult.id&&r.age===currentResult.age);
  const cur=results.find(r=>r.id===currentResult.id)||currentResult;
  // Draw others
  ctx.globalAlpha=0.5;
  others.forEach(r=>{
    ctx.beginPath();ctx.arc(xS(r.age),yS(r.score),5,0,Math.PI*2);
    ctx.fillStyle=cMuted;ctx.fill();
  });
  // Draw same age
  ctx.globalAlpha=0.9;
  sameAge.forEach(r=>{
    ctx.beginPath();ctx.arc(xS(r.age),yS(r.score),6,0,Math.PI*2);
    ctx.fillStyle=cPrimary;ctx.fill();
  });
  ctx.globalAlpha=1;
  // Draw current player
  const px=xS(cur.age),py=yS(cur.score);
  ctx.beginPath();ctx.arc(px,py,16,0,Math.PI*2);
  ctx.fillStyle=cGold;ctx.globalAlpha=0.15;ctx.fill();
  ctx.globalAlpha=1;
  ctx.beginPath();ctx.arc(px,py,8,0,Math.PI*2);
  ctx.fillStyle=cGold;ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=2;ctx.stroke();
  // Name label
  ctx.font='bold 12px system-ui';
  ctx.fillStyle=cText;
  ctx.textAlign='center';ctx.textBaseline='bottom';
  ctx.fillText(cur.name,px,py-18);
}
async function endGame(){
  const r=buildCurrentResult();
  await saveResult(r);
  const all=(await loadResults()).sort((a,b)=>b.playedAt-a.playedAt);
  E.finalScore.textContent=r.score.toFixed(1);
  E.finalAge.textContent=r.age;
  E.finalAnswered.textContent=r.answersCount;
  const t=r.gameTime||0;
  E.finalTime.textContent=t>=60?`${Math.floor(t/60)}m ${t%60}s`:`${t}s`;

  const sorted=rankResults(all);
  const rankIdx=sorted.findIndex(x=>x.id===r.id);
  const rank=rankIdx+1;
  let msg='';
  if(sorted.length>1){
    const top=sorted[0];
    if(rank===1){
      msg='Sei il migliore in classifica! 🏆';
    }else{
      msg=`Sei #${rank} su ${sorted.length} giocatori. `;
      if(Number(top.score)>(Number(r.score)||0)){
        msg+=`Il primo (${escapeHtml(top.name)}) ha ${(Number(top.score)-(Number(r.score)||0)).toFixed(1)} punti in più.`;
      }else if(Number(top.score)===(Number(r.score)||0)&&getCorrectCount(top)>getCorrectCount(r)){
        msg+=`Il primo (${escapeHtml(top.name)}) ha ${getCorrectCount(top)-getCorrectCount(r)} risposte esatte in più.`;
      }else if((top.gameTime||0)<(r.gameTime||0)){
        const d=(r.gameTime||0)-(top.gameTime||0);
        msg+=`Il primo (${escapeHtml(top.name)}) è più veloce di ${d>=60?`${Math.floor(d/60)}m ${d%60}s`:d+'s'}.`;
      }
    }
  }else{
    msg='Sei il primo giocatore! 🏆';
  }
  E.percentileText.textContent=msg;
  renderLeaderboard(all,r.id);
  stopTimer();
  E.gameBlock.classList.add('hidden');
  E.resultsBlock.classList.remove('hidden');
  E.mainNav.classList.add('hidden');
  localStorage.setItem(STORAGE_LAST_RESULT, r.id);
  requestAnimationFrame(()=>renderScatterChart(all,r));
}
window.addEventListener('resize',()=>{
  if(_chartData)renderScatterChart(_chartData.results,_chartData.currentResult);
});
function activeSeconds(){
  return accumulatedTime+(tickStart!==null?Math.floor((Date.now()-tickStart)/1000):0);
}
function formatTime(sec){
  sec=Math.max(0,sec);
  const h=Math.floor(sec/3600);
  const m=Math.floor((sec%3600)/60);
  const s=sec%60;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function startTimer(){
  if(tickStart===null)tickStart=Date.now();
  if(timerInterval)clearInterval(timerInterval);
  E.liveTimer.style.display='';
  const update=()=>{E.liveTimer.textContent=formatTime(activeSeconds())};
  update();
  timerInterval=setInterval(update,1000);
}
function pauseTimer(){
  clearInterval(timerInterval);
  timerInterval=null;
  if(tickStart!==null){
    accumulatedTime+=Math.floor((Date.now()-tickStart)/1000);
    tickStart=null;
  }
}
function stopTimer(){
  clearInterval(timerInterval);
  timerInterval=null;
  tickStart=null;
  accumulatedTime=0;
  E.liveTimer.style.display='none';
}
function updateHud(){
  E.hudName.textContent=currentPlayer.name;
  E.hudAge.textContent=currentPlayer.age;
  E.hudProgress.textContent=`${currentPlayer.answersCount}/${QUESTIONS_PER_GAME}`;
  E.hudScore.textContent=currentPlayer.score.toFixed(1);
}
function resetGame(){
  usedQuestions=new Set();
  currentQuestion=null;
  currentPair=[];
  E.startForm.reset();
  E.prizeResult.textContent='';
  E.prizeResult.classList.add('hidden');
  E.claimPrizeBtn.disabled=false;
  E.mainNav.classList.remove('hidden');
  E.startBlock.classList.remove('hidden');
  E.gameBlock.classList.add('hidden');
  E.resultsBlock.classList.add('hidden');
  stopTimer();
  E.categoryStage.classList.remove('hidden');
  E.questionStage.classList.add('hidden');
  E.feedback.textContent='';
}

E.tabButtons.forEach(b=>b.onclick=()=>{
  if(b.dataset.tab==='playScreen')E.builderTab.classList.add('hidden');
  switchTab(b.dataset.tab);
});
E.langToggle.onclick=()=>{
  lang=lang==='it'?'en':'it';
  E.langToggle.textContent=lang==='en'?'🇮🇹 IT':'🇬🇧 EN';
  if(E.questionStage.classList.contains('hidden')===false&&currentQuestion)renderQuestion();
  else if(E.categoryStage.classList.contains('hidden')===false&&currentPair.length)renderCategories();
  else if(E.resultsBlock.classList.contains('hidden')===false){
    const all=JSON.parse(localStorage.getItem(STORAGE_RESULTS)||'[]');
    const r=all.find(x=>x.id===localStorage.getItem(STORAGE_LAST_RESULT));
    if(r)renderLeaderboard(all,r.id);
  }
  if(E.builderScreen.classList.contains('active'))updateBuilder();
};

E.questionForm.onsubmit=e=>{
  e.preventDefault();
  const payload={
    category:E.qCategory.value.trim(),
    text:E.qText.value.trim(),
    choices:[E.qChoice0.value.trim(),E.qChoice1.value.trim(),E.qChoice2.value.trim(),E.qChoice3.value.trim()],
    correctIndex:Number(E.qCorrectIndex.value)
  };
  if(!payload.category||!payload.text||payload.choices.some(c=>!c)||![1,2,3,4].includes(payload.correctIndex))return;
  if(editingId!==null){
    const idx=questions.findIndex(q=>q.id===editingId);
    if(idx>-1)questions[idx]={...questions[idx],...payload};
    updateBuilder();
    resetForm();
    E.builderNotice.textContent='Domanda modificata.';
  }else{
    questions.push({...payload,categoryEn:'',textEn:'',choicesEn:[],id:`q-${Date.now()}`});
    updateBuilder();
    resetForm();
    E.builderNotice.textContent='Domanda aggiunta.';
  }
};

E.cancelEditBtn.onclick=()=>{
  resetForm();
  E.builderNotice.textContent='Modifica annullata.';
};
E.exportBtn.onclick=()=>{
  const blob=new Blob([JSON.stringify(questions,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='quiz-questions.json';
  a.click();
};
E.importBtn.onclick=importJSON;
E.seedBtn.onclick=()=>{
  seedResults();
  E.builderNotice.textContent='20 sample results loaded into scoreboard.';
};
E.clearResultsBtn.onclick=async()=>{
  localStorage.removeItem(STORAGE_RESULTS);
  E.builderNotice.textContent='Results cleared.';
  await updateAdminResults();
  try {
    await fetch('/api/results/clear', { method: 'POST', headers: adminHeaders() });
  } catch(err) {
    console.error("Failed to clear results on server:", err);
  }
};

E.startForm.onsubmit=async e=>{
  e.preventDefault();
  if(questions.length<20){
    alert('Servono almeno 20 domande.');
    return;
  }
  const name=E.playerName.value.trim();
  const birthYear=parseInt(E.birthYear.value,10);
  // Secret admin unlock
  if(name==='Admin'&&birthYear===1993){
    if(!adminToken())promptAdminToken();
    E.builderTab.classList.remove('hidden');
    switchTab('builderScreen');
    E.startForm.reset();
    return;
  }
  const currentYear=new Date().getFullYear();
  if(!name||!birthYear||birthYear<1900||birthYear>currentYear)return;
  currentPlayer={
    name,
    birthYear,
    age:currentYear-birthYear,
    score:0,
    directCorrectCount:0,
    correctCount:0,
    answersCount:0,
    answeredIds:[],
    startTime:Date.now()
  };
  const allResults=await loadResults();
  const prevIds=new Set();
  allResults.forEach(r=>{
    if(r.name===name&&r.birthYear===birthYear&&Array.isArray(r.answeredIds)){
      r.answeredIds.forEach(id=>prevIds.add(String(id)));
    }
  });
  const idMap=new Map(questions.map(q=>[String(q.id), q.id]));
  usedQuestions=new Set([...prevIds].filter(sid=>idMap.has(sid)).map(sid=>idMap.get(sid)));
  E.mainNav.classList.add('hidden');
  E.startBlock.classList.add('hidden');
  E.resultsBlock.classList.add('hidden');
  E.gameBlock.classList.remove('hidden');
  startTimer();
  startTurn();
};

E.btnDirectCorrect.onclick=()=>{
  reveal();
  const correctBtn=E.choiceButtons.children[currentQuestion.correctIndex-1];
  if(correctBtn)correctBtn.classList.add('correct');
  endQuestion(2,lang==='en'?'Direct correct: +2 points.':'Risposta diretta esatta: +2 punti.',true);
};
E.btnDirectWrong.onclick=()=>{
  currentValue=1.5;
  E.questionValue.textContent='1.5';
  reveal();
  enableChoices();
  E.feedback.textContent=lang==='en'?'Direct wrong: now use the 4 choices, max 1.5 points.':'Risposta diretta sbagliata: ora puoi usare le 4 scelte, valore massimo 1.5 punti.';
  E.btnDirectCorrect.disabled=true;
  E.btnDirectWrong.disabled=true;
  E.btnShowChoices.disabled=true;
};
E.btnShowChoices.onclick=()=>{
  currentValue=1;
  E.questionValue.textContent='1.0';
  reveal();
  enableChoices();
  E.feedback.textContent=lang==='en'?'Choices open: answer correctly for 1 point.':'Hai aperto le risposte: se indovini prendi 1 punto.';
  E.btnDirectCorrect.disabled=true;
  E.btnDirectWrong.disabled=true;
  E.btnShowChoices.disabled=true;
};
E.btnNextTurn.onclick=startTurn;
E.confirmOverlay=document.getElementById('confirmOverlay');
E.confirmYes=document.getElementById('confirmYes');
E.confirmNo=document.getElementById('confirmNo');
let _confirmCb=null;
E.confirmYes.onclick=()=>{E.confirmOverlay.classList.add('hidden');if(_confirmCb)_confirmCb(true);_confirmCb=null};
E.confirmNo.onclick=()=>{E.confirmOverlay.classList.add('hidden');if(_confirmCb)_confirmCb(false);_confirmCb=null};
E.confirmOverlay.onclick=e=>{if(e.target===E.confirmOverlay){E.confirmOverlay.classList.add('hidden');if(_confirmCb)_confirmCb(false);_confirmCb=null}};
function showConfirm(cb){_confirmCb=cb;E.confirmOverlay.classList.remove('hidden')}
E.playAgainBtn.onclick=()=>{
  showConfirm(yes=>{
    if(yes){
      localStorage.removeItem(STORAGE_LAST_RESULT);
      resetGame();
    }
  });
};
E.claimPrizeBtn.onclick=e=>{
  const prize=e.offsetX<E.claimPrizeBtn.offsetWidth/2
    ?'Pesca dalla busta bianca 🛍️'
    :'Pesca dal sacchetto nero 💰';
  E.prizeResult.textContent=prize;
  E.prizeResult.classList.remove('hidden');
  E.claimPrizeBtn.disabled=true;
};

document.querySelectorAll('.results-tab').forEach(btn=>{
  btn.onclick=()=>{
    document.querySelectorAll('.results-tab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('#resultsBlock [id^="rtab-"]').forEach(el=>el.classList.add('hidden'));
    const target=document.getElementById('rtab-'+btn.dataset.rtab);
    if(target){target.classList.remove('hidden');if(btn.dataset.rtab==='chart'&&_chartData)requestAnimationFrame(()=>renderScatterChart(_chartData.results,_chartData.currentResult))}
  };
});

const toggleHeader=document.getElementById('toggleAdminResults');
const toggleBtn=document.getElementById('toggleAdminResultsBtn');
const resultsContent=document.getElementById('adminResultsContent');
if(toggleHeader&&toggleBtn&&resultsContent){
  toggleHeader.onclick=()=>{
    const isHidden=resultsContent.classList.contains('hidden');
    if(isHidden){
      resultsContent.classList.remove('hidden');
      toggleBtn.textContent='Nascondi ▲';
    }else{
      resultsContent.classList.add('hidden');
      toggleBtn.textContent='Mostra ▼';
    }
  };
}

const assocHeader=document.getElementById('toggleAssocQuestions');
const assocBtn=document.getElementById('toggleAssocBtn');
const assocContent=document.getElementById('assocQuestionsContent');
if(assocHeader&&assocBtn&&assocContent){
  assocHeader.onclick=()=>{
    const isHidden=assocContent.classList.contains('hidden');
    if(isHidden){
      assocContent.classList.remove('hidden');
      assocBtn.textContent='Nascondi ▲';
      renderQuestionAssoc();
    }else{
      assocContent.classList.add('hidden');
      assocBtn.textContent='Mostra ▼';
    }
  };
}

(async()=>{
  try{
    const res=await fetch('quiz-questions.json');
    if(res.ok)defaultQuestions=await res.json();
  }catch{}
  questions=await loadQuestions();
  saveQuestions();

  try {
    const res = await fetch('/api/results');
    if (res.ok) {
      const serverResults = await res.json();
      if (Array.isArray(serverResults) && serverResults.length > 0) {
        const local=JSON.parse(localStorage.getItem(STORAGE_RESULTS)||'null');
        if (Array.isArray(local) && local.length) {
          const merged = [...local];
          serverResults.forEach(sr => {
            const idx = merged.findIndex(m => m.id === sr.id);
            if (idx !== -1) merged[idx] = sr;
            else merged.push(sr);
          });
          localStorage.setItem(STORAGE_RESULTS, JSON.stringify(merged));
        } else {
          localStorage.setItem(STORAGE_RESULTS, JSON.stringify(serverResults));
        }
      }
    }
  } catch(err) {
    console.warn("Failed to fetch results from server, using local cache:", err);
  }

  updateBuilder();
  await updateAdminResults();

  const allResults=await loadResults();
  let lastResultId=localStorage.getItem(STORAGE_LAST_RESULT);
  let r=lastResultId?allResults.find(x=>x.id===lastResultId):null;
  if(!r&&allResults.length){
    r=allResults.reduce((a,b)=>a.playedAt>b.playedAt?a:b);
    localStorage.setItem(STORAGE_LAST_RESULT, r.id);
  }
  if(r){
      E.finalScore.textContent=Number(r.score).toFixed(1);
      E.finalAge.textContent=r.age;
      E.finalAnswered.textContent=r.answersCount;
      const t=r.gameTime||0;
      E.finalTime.textContent=t>=60?`${Math.floor(t/60)}m ${t%60}s`:`${t}s`;
      const sorted=rankResults(allResults);
      const rankIdx=sorted.findIndex(x=>x.id===r.id);
      const rank=rankIdx+1;
      let msg='';
      if(sorted.length>1){
        const top=sorted[0];
        if(rank===1)msg='Sei il migliore in classifica! 🏆';
        else{
          msg=`Sei #${rank} su ${sorted.length} giocatori. `;
          if(Number(top.score)>(Number(r.score)||0))msg+=`Il primo (${escapeHtml(top.name)}) ha ${(Number(top.score)-(Number(r.score)||0)).toFixed(1)} punti in più.`;
          else if(Number(top.score)===(Number(r.score)||0)&&getCorrectCount(top)>getCorrectCount(r))msg+=`Il primo (${escapeHtml(top.name)}) ha ${getCorrectCount(top)-getCorrectCount(r)} risposte esatte in più.`;
          else if((top.gameTime||0)<(r.gameTime||0)){const d=(r.gameTime||0)-(top.gameTime||0);msg+=`Il primo (${escapeHtml(top.name)}) è più veloce di ${d>=60?`${Math.floor(d/60)}m ${d%60}s`:d+'s'}.`;}
        }
      }else msg='Sei il primo giocatore! 🏆';
      E.percentileText.textContent=msg;
      try{renderLeaderboard(allResults,r.id)}catch(e){console.warn('leaderboard error',e)}
      E.startBlock.classList.add('hidden');
      E.gameBlock.classList.add('hidden');
      E.resultsBlock.classList.remove('hidden');
      E.mainNav.classList.add('hidden');
      requestAnimationFrame(()=>renderScatterChart(allResults,r));
    }
  })();
