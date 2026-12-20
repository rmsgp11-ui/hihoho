// 지호 국어 문법 — 끝없이 묻고, 틀리면 쪼개서 다시 묻는 엔진
(function(){
const {LESSONS,PARTS,VIDEO}=window.KGL;const U=window.KGU;
const KEY='kgram-v1';
const PASS=0.8, TESTN=10, PARTN=12, REVN=8, INT=[1,3,7,14,30,60];
const ORDER=['L1','L2','L3','L4','L5','P1','L6','L7','P2','L8','L9','L10','L11','L12','L13','L14','L15','L16','P3'];
const BY={};LESSONS.forEach(l=>BY[l.id]=l);PARTS.forEach(p=>{BY[p.id]=p;p.gens=p.from.flatMap(id=>BY[id].gens.map(g=>Object.assign({},g,{lid:id})).filter(g=>g.id!=='fix'||true)).concat((p.extra||[]).map(g=>Object.assign({},g,{lid:p.id})))});
LESSONS.forEach(l=>l.gens.forEach(g=>g.lid=l.id));
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let D;try{D=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(!D)D={L:{},log:{},v:1};
const J=h=>U.josa(h);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}push()};
const rec=id=>D.L[id]||(D.L[id]={pass:0,stage:0,due:null,tests:[],g:{},n:0,ok:0});
const unlocked=id=>{const i=ORDER.indexOf(id);return i===0||!!rec(ORDER[i-1]).pass};
const dueList=()=>ORDER.filter(id=>{const r=D.L[id];return r&&r.pass&&r.due&&r.due<=today()});
const name=id=>BY[id].title;
const num=id=>id[0]==='L'?(+id.slice(1))+'강':'실력 확인';
function logAns(lid,gid,ok){const r=rec(lid);r.n++;if(ok)r.ok++;const g=r.g[gid]||(r.g[gid]={n:0,ok:0});g.n++;if(ok)g.ok++;const t=today();const L=D.log[t]||(D.log[t]={n:0,ok:0});L.n++;if(ok)L.ok++;save()}

/* ─── 문제 정리 ─── */
function norm(q){if(!q)return q;if(q._shuf){const c=q.o[q.a];q.o=U.shuf(q.o);q.a=q.o.indexOf(c);delete q._shuf}
  if(q.a<0&&q._c!=null)q.a=q.o.indexOf(q._c);return q}
function gen(g){for(let i=0;i<25;i++){let q;try{q=g.f()}catch(e){console.error(g.id,e);q=null}if(!q)continue;if(S&&S.recent.includes(q.key)&&i<20)continue;q=norm(q);q.gid=g.id;q.lid=g.lid;q._g=g;return q}return null}

/* ─── 세션 ─── */
let S=null;
function start(mode,id){
  const L=BY[id];
  let gens;
  if(mode==='review'){gens=dueList().flatMap(x=>BY[x].gens)}else gens=L.gens;
  S={mode,id,gens,n:0,score:0,total:mode==='test'?(id[0]==='P'?PARTN:TESTN):mode==='review'?REVN:Infinity,queue:[],recent:[],st:{},answered:0,rr:U.shuf(gens.slice()),missed:new Set()};
  if(mode==='learn'||mode==='free'){gens.forEach(g=>S.st[g.id]=0);const r=rec(id);if(r.retry)r.retry.forEach(g=>S.st[g]=-1)}
  next();
}
function pickGen(){
  if(S.mode==='learn'||S.mode==='free'){
    const last=S.lastG;let pool=S.gens.filter(g=>g!==last);if(!pool.length)pool=S.gens;
    const w=pool.map(g=>g.w*((S.st[g.id]||0)>=2?0.35:1.6));let t=Math.random()*w.reduce((a,b)=>a+b,0);
    for(let i=0;i<pool.length;i++){t-=w[i];if(t<=0)return pool[i]}return pool[0];
  }
  if(!S.rr.length)S.rr=U.shuf(S.gens.slice());return S.rr.pop();
}
function next(){
  if(S.mode==='learn'&&S.n>=8&&S.gens.every(g=>(S.st[g.id]||0)>=2))return readyTest();
  if(S.total!==Infinity&&S.answered>=S.total)return finish();
  let q=null;const qi=S.queue.findIndex(x=>x.at<=S.n);
  if(qi>=0){const it=S.queue.splice(qi,1)[0];q=gen(it.g);if(q)q.sib=1}
  if(!q){for(let i=0;i<8&&!q;i++){const g=pickGen();S.lastG=g;q=gen(g)}}
  S.n++;S.recent.push(q.key);if(S.recent.length>14)S.recent.shift();
  S.cur={q,tries:0,phase:'main',subs:null,si:0};
  draw();
}
function sibling(q){if(S.mode==='learn'||S.mode==='free'||S.mode==='review')S.queue.push({g:q._g,at:S.n+2})}

/* ─── 그리기 ─── */
function endP(s){const l=s[s.length-1];const w=l[l.length-1].w;return /니$/.test(w)?'?':/구나$/.test(w)?'!':'.'}
function sentHTML(q,tap){
  return '<div class="sent">'+q.sent.map((ej,ei)=>'<span class="ej">'+ej.map(t=>{
    const ul=q.ul===t?' ul':'';
    if(tap)return `<button class="tk" data-si="${t.si}" data-ei="${t.ei}" data-pi="${t.pi}">${esc(t.w)}</button>`;
    return `<span class="pc${ul}">${esc(t.w)}</span>`}).join('')+(ej.length===1&&ej[0].tag==='감'?',':'')+'</span>').join(' ')+endP(q.sent)+'</div>';
}
function head(){
  const L=BY[S.id];const md={learn:'연습',free:'자유 연습',test:'통과 시험',review:'오늘의 복습'}[S.mode];
  let prog='';
  if(S.mode==='learn'){const m=S.gens.filter(g=>(S.st[g.id]||0)>=2).length;prog=`<div class="bar"><i style="width:${Math.round(m/S.gens.length*100)}%"></i></div><div class="pt">문제 유형 ${m}/${S.gens.length} 통과 · 유형마다 다른 문장으로 2번 연속 맞히면 통과</div>`}
  else if(S.total!==Infinity)prog=`<div class="bar"><i style="width:${Math.round(S.answered/S.total*100)}%"></i></div><div class="pt">${S.answered}/${S.total} · 첫 번째에 맞힌 문제 ${S.score}개</div>`;
  else prog=`<div class="pt">푼 문제 ${S.answered}개 · 첫 번째에 맞힌 문제 ${S.score}개</div>`;
  return `<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${S.mode==='review'?'오늘의 복습':esc(num(S.id)+' '+name(S.id))}<small>${md}</small></div></div>${prog}`;
}
function qHTML(q,label){
  let h=`<div class="card q">${label?`<div class="lab">${label}</div>`:''}`;
  if(q.sib)h+='<div class="lab sib">🔁 다른 문장으로 다시 확인</div>';
  if(q.k==='tap'){h+=`<div class="qp">${q.p}</div>`+sentHTML(q,1)}
  else{h+=`<div class="qp">${q.p}</div>`+(q.sent?sentHTML(q,0):'');h+='<div class="opts">'+q.o.map((o,i)=>`<button class="opt${q.en?' en':''}" data-i="${i}">${o}</button>`).join('')+'</div>'}
  return h+'<div id="fb"></div></div>';
}
function draw(){
  const c=S.cur;let q=c.q,label='';
  if(c.phase==='sub'){q=c.subs[c.si];label=`🔎 쪼개서 물어보기 ${c.si+1}/${c.subs.length}`}
  if(c.phase==='retry')label='💪 이제 처음 문제를 다시!';
  $('#app').innerHTML=J(head()+(c.phase==='sub'?`<div class="orig">처음 문제: ${c.q.p.replace(/<br>/g,' ')}</div>`:'')+qHTML(q,label));
  $('#home').onclick=goHome;
  if(q.k==='tap')document.querySelectorAll('.tk').forEach(b=>b.onclick=()=>onTap(b));
  else document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>onPick(+b.dataset.i,b));
}
function fb(cls,html,btn){$('#fb').innerHTML=J(`<div class="fb ${cls}">${html}</div>`+(btn?`<div class="nav"><button class="btn" id="nx">${btn}</button></div>`:''));if(btn){$('#nx').onclick=()=>S._next();$('#nx').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest',behavior:'smooth'})}}
function lock(){document.querySelectorAll('.opt,.tk').forEach(b=>b.disabled=true)}

function onPick(i,b){
  const c=S.cur;
  if(c.phase==='sub'){const sq=c.subs[c.si];lock();
    if(i===sq.a){b.classList.add('ok');fb('ok','⭕ 맞아요! '+(sq.e||''),'다음 ▶')}
    else{b.classList.add('no');document.querySelectorAll('.opt')[sq.a].classList.add('ok');fb('show','정답은 「'+sq.o[sq.a]+'」. '+(sq.e||''),'알겠어요 ▶')}
    S._next=()=>{c.si++;if(c.si>=c.subs.length){c.phase='retry';draw()}else draw()};return}
  const q=c.q;
  if(i===q.a){lock();b.classList.add('ok');return correct()}
  b.classList.add('no');b.disabled=true;c.tries++;wrong(q.o[i]);
}
function onTap(b){
  const c=S.cur,q=c.q;const t=q.sent[+b.dataset.ei][+b.dataset.pi];
  if(t.tag===q.tag){lock();b.classList.add('ok');return correct()}
  b.classList.add('no');b.disabled=true;c.tries++;c.tapWrong=t;wrong(t.w);
}
function correct(){
  const c=S.cur,q=c.q;
  if(c.phase==='main'&&c.tries===0){record(true);fb('ok','⭕ 정답! '+(q.e||''),'다음 ▶');S._next=next;return}
  if(c.phase==='main'){record(false);sibling(q);fb('ok','⭕ 맞았어요! '+(q.e||'')+'<br><small>힌트를 보고 맞혔으니, 조금 뒤에 다른 문장으로 한 번 더 물어볼게요.</small>','다음 ▶');S._next=next;return}
  sibling(q);fb('ok','⭕ 이제 알았죠! '+(q.e||'')+'<br><small>잊지 않게 다른 문장으로 다시 물어볼게요.</small>','다음 ▶');S._next=next;
}
function wrong(picked){
  const c=S.cur,q=c.q;
  if(c.phase==='retry'){lock();reveal();sibling(q);fb('show','정답을 확인해요. '+(q.e||'')+'<br><small>괜찮아요. 다른 문장으로 다시 나와요.</small>','다음 ▶');S._next=next;return}
  if(c.tries===1&&q.h){fb('try','💡 힌트: '+q.h+'<br><small>다시 골라 보세요.</small>');return}
  record(false);lock();
  let subs=q.k==='tap'?tapSubs(q,c.tapWrong):(typeof q.sub==='function'?q.sub(picked):q.sub);
  subs=(subs||[]).map(norm).filter(Boolean);
  if(subs.length){c.subs=subs;c.si=0;fb('try','괜찮아요! 작게 쪼개서 하나씩 물어볼게요.','좋아요 ▶');S._next=()=>{c.phase='sub';draw()};return}
  reveal();sibling(q);fb('show','정답은 「'+(q.k==='tap'?q.sent.flat().filter(t=>t.tag===q.tag).map(t=>t.w).join(', '):q.o[q.a])+'」. '+(q.e||''),'다음 ▶');S._next=next;
}
function tapSubs(q,t){return t?window.KGL.posTree(t).concat([{k:'mc',p:`그러면 ${"'"+t.w+"'"}의 품사는?`,o:[window.KGL.N[t.tag],window.KGL.N[q.tag]].sort(),a:-1,_c:window.KGL.N[t.tag],e:window.KGL.expTok(t)}]):[]}
function reveal(){const q=S.cur.q;if(q.k==='tap'){document.querySelectorAll('.tk').forEach(b=>{const t=q.sent[+b.dataset.ei][+b.dataset.pi];if(t.tag===q.tag)b.classList.add('ok')})}else{const o=document.querySelectorAll('.opt');if(o[q.a])o[q.a].classList.add('ok')}}
function record(ok){
  const q=S.cur.q;S.answered++;if(ok)S.score++;else S.missed.add(q.gid);
  logAns(S.mode==='review'?q.lid:S.id,q.gid,ok);
  if(S.mode==='learn'||S.mode==='free')S.st[q.gid]=ok?Math.max(0,S.st[q.gid]||0)+1:0;
}

/* ─── 끝 ─── */
function readyTest(){
  $('#app').innerHTML=J(head()+`<div class="card center"><div class="big">🎯</div><h2>모든 문제 유형을 통과했어요!</h2><p>이제 <b>통과 시험 ${TESTN}문제</b>. 첫 번째에 <b>${Math.ceil(TESTN*PASS)}개 이상</b> 맞히면(80%) 다음 강이 열려요.</p><div class="nav c"><button class="btn" id="go">시험 시작</button></div></div>`);
  $('#home').onclick=goHome;$('#go').onclick=()=>start('test',S.id);
}
function finish(){
  const pct=S.total?S.score/S.total:0,ok=pct>=PASS-1e-9;const id=S.id;let msg='',btns='';
  if(S.mode==='test'){const r=rec(id);r.tests.push({d:today(),s:S.score,t:S.total});
    if(ok){const first=!r.pass;r.pass=1;r.retry=null;if(first){r.stage=0;r.due=addDays(today(),INT[0])}
      const nx=ORDER[ORDER.indexOf(id)+1];msg=`<div class="big">🎉</div><h2>통과! ${S.score}/${S.total}</h2><p>${nx?`<b>${num(nx)} ${esc(name(nx))}</b>${nx[0]==='P'?'에 도전할 수 있어요.':'이(가) 열렸어요.'}`:'3부까지 모두 끝냈어요! 이제 복습으로 잊지 않게 지켜요.'}<br>이 강은 내일, 3일, 7일, 14일… 뒤에 복습으로 다시 나와요.</p>`;
      btns=(nx?`<button class="btn" id="b1">다음으로 ▶</button>`:'')+`<button class="btn light" id="b0">처음 화면</button>`}
    else{r.retry=[...S.missed];msg=`<div class="big">💪</div><h2>${S.score}/${S.total} — 아직 80%가 안 돼요</h2><p>${Math.ceil(S.total*PASS)}개 이상이어야 통과예요. 틀린 유형을 다시 연습하고 재도전해요.</p>`;btns=`<button class="btn" id="b2">다시 연습하기</button><button class="btn light" id="b0">처음 화면</button>`}
    save()}
  else if(S.mode==='review'){
    const due=dueList();due.forEach(x=>{const r=rec(x);const miss=[...S.missed].some(g=>BY[x].gens.some(gg=>gg.id===g&&gg.lid===x));
      if(ok&&!miss){r.stage=Math.min(r.stage+1,INT.length-1)}else if(!ok){r.stage=0}r.due=addDays(today(),INT[r.stage])});save();
    msg=ok?`<div class="big">🌟</div><h2>복습 통과! ${S.score}/${S.total}</h2><p>다음 복습은 더 나중에 나와요. 이제 새 강을 공부해도 돼요.</p>`:`<div class="big">🔁</div><h2>${S.score}/${S.total} — 복습 다시</h2><p>80%가 안 됐어요. 이 강들은 내일 다시 복습에 나와요. 지금 틀린 유형을 연습해 보세요.</p>`;
    btns=`<button class="btn" id="b0">처음 화면</button>`}
  $('#app').innerHTML=J(head()+`<div class="card center">${msg}<div class="nav c">${btns}</div></div>`);
  $('#home').onclick=goHome;const b=k=>$(k);
  if(b('#b0'))b('#b0').onclick=goHome;
  if(b('#b1'))b('#b1').onclick=()=>openLesson(ORDER[ORDER.indexOf(id)+1]);
  if(b('#b2'))b('#b2').onclick=()=>start('learn',id);
}

/* ─── 개념 카드 ─── */
function cards(id,i){
  const L=BY[id];const c=L.cards[i];
  $('#app').innerHTML=J(`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${esc(num(id)+' '+L.title)}<small>개념 ${i+1}/${L.cards.length}</small></div></div>
  <div class="card concept"><h2>${c[0]}</h2><p>${c[1]}</p><div class="ex">${c[2]}</div></div>
  <div class="nav">${i>0?'<button class="btn light" id="pv">‹ 이전</button>':'<span></span>'}<button class="btn" id="nv">${i<L.cards.length-1?'다음 ›':'문제 풀러 가기 ▶'}</button></div>`);
  $('#home').onclick=goHome;if($('#pv'))$('#pv').onclick=()=>cards(id,i-1);
  $('#nv').onclick=()=>{if(i<L.cards.length-1)cards(id,i+1);else start(rec(id).pass?'free':'learn',id)};
}
function openLesson(id){
  if(!unlocked(id))return;
  if(dueList().length&&!rec(id).pass){return reviewFirst()}
  const L=BY[id],r=rec(id);
  if(id[0]==='P'){
    $('#app').innerHTML=J(`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${esc(L.title)}</div></div><div class="card center"><div class="big">🏁</div><h2>${esc(L.title)}</h2><p>앞에서 배운 강들이 섞여서 <b>${PARTN}문제</b> 나와요. <b>${Math.ceil(PARTN*PASS)}개 이상</b> 첫 번째에 맞히면 통과!</p>${r.tests.length?`<p class="sub">지난 기록: ${r.tests.slice(-3).map(t=>t.s+'/'+t.t).join(', ')}</p>`:''}<div class="nav c"><button class="btn" id="go">시작</button>${r.pass?'<button class="btn light" id="fr">섞어서 자유 연습</button>':''}</div></div>`);
    $('#home').onclick=goHome;$('#go').onclick=()=>start('test',id);if($('#fr'))$('#fr').onclick=()=>start('free',id);return}
  if(!r.pass)return video(id);
  $('#app').innerHTML=J(`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${esc(num(id)+' '+L.title)}</div></div><div class="card center"><div class="big">✅</div><h2>통과한 강이에요</h2><p class="sub">시험 기록: ${r.tests.slice(-3).map(t=>t.s+'/'+t.t).join(', ')}</p><div class="nav c col"><button class="btn" id="fr">끝없이 연습하기</button><button class="btn light" id="vd">📺 강의 다시 보기</button><button class="btn light" id="cd">개념 다시 보기</button><button class="btn light" id="ts">통과 시험 다시 보기</button></div></div>`);
  $('#home').onclick=goHome;$('#fr').onclick=()=>start('free',id);$('#cd').onclick=()=>cards(id,0);$('#vd').onclick=()=>video(id);$('#ts').onclick=()=>start('test',id);
}
function video(id){
  const L=BY[id],r=rec(id),u=VIDEO[id];if(!u)return cards(id,0);
  $('#app').innerHTML=J(`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${esc(num(id)+' '+L.title)}<small>1단계 · 강의 보기</small></div></div>
  <div class="card center"><div class="big">📺</div><h2>먼저 선생님 강의를 봐요</h2><p>빠작 교재 ${num(id)} 동영상 강의예요. 끝까지 보고 돌아오면<br>개념 정리 → 끝까지 묻기 문제가 시작돼요.</p>
  <div class="nav c col"><a class="btn" id="go" href="${u}" target="_blank" rel="noopener">▶ 강의 열기 (새 창)</a><button class="btn light" id="dn" ${r.vid?'':'disabled'}>${r.vid?'강의 다 봤어요 → 개념 정리':'강의를 열면 이 버튼이 켜져요'}</button></div>
  ${r.vid?`<p class="sub">강의 본 날: ${r.vid.slice(5).replace('-','/')}</p>`:''}</div>`);
  $('#home').onclick=goHome;
  $('#go').onclick=()=>{r.vid=r.vid||today();save();const b=$('#dn');b.disabled=false;b.textContent='강의 다 봤어요 → 개념 정리'};
  $('#dn').onclick=()=>cards(id,0);
}
function reviewFirst(){
  const due=dueList();
  $('#app').innerHTML=J(`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">오늘의 복습</div></div><div class="card center"><div class="big">🧠</div><h2>복습부터 해요!</h2><p>배운 걸 잊기 전에 다시 꺼내야 머리에 오래 남아요.<br><b>${due.map(x=>num(x)+' '+name(x)).join(', ')}</b><br>${REVN}문제 중 ${Math.ceil(REVN*PASS)}개 이상 맞히면 통과.</p><div class="nav c"><button class="btn" id="go">복습 시작</button></div></div>`);
  $('#home').onclick=goHome;$('#go').onclick=()=>start('review',due[0]);
}

/* ─── 처음 화면 ─── */
function goHome(){
  S=null;const due=dueList();const t=D.log[today()]||{n:0,ok:0};
  let h=`<div class="top"><div class="tt big1">국어 문법 끝까지 묻기</div><button class="back" id="par">부모</button></div>
  <div class="today">오늘 푼 문제 <b>${t.n}</b> · 첫 번째에 맞힘 <b>${t.n?Math.round(t.ok/t.n*100):0}%</b></div>`;
  if(due.length)h+=`<div class="card due"><b>🧠 오늘의 복습 ${due.length}개</b><div class="sub">${due.map(x=>num(x)+' '+esc(name(x))).join(' · ')}</div><button class="btn" id="rv">복습 시작</button><div class="sub">복습을 끝내야 새 강이 열려요.</div></div>`;
  const parts=[['1부 어휘',['L1','L2','L3','L4','L5','P1']],['2부 단어 형성',['L6','L7','P2']],['3부 품사',['L8','L9','L10','L11','L12','L13','L14','L15','L16','P3']]];
  let curSet=false;
  parts.forEach(([pt,ids])=>{h+=`<h3 class="ph">${pt}</h3><div class="grid">`;ids.forEach(id=>{const r=rec(id),u=unlocked(id);let st,cl;
    if(r.pass){st='✅ '+(r.tests.length?r.tests[r.tests.length-1].s+'/'+r.tests[r.tests.length-1].t:'');cl='done'}else if(u){st=curSet?'▶':'▶ 지금 할 차례';cl='now';curSet=true}else{st='🔒';cl='lock'}
    h+=`<button class="les ${cl}" data-id="${id}" ${u?'':'disabled'}><span class="no">${num(id)}</span><span class="nm">${esc(BY[id].title.replace(/^\d부 /,''))}</span><span class="st">${st}</span>${r.pass&&r.due?`<span class="dd">복습 ${r.due.slice(5).replace('-','/')}</span>`:''}</button>`});h+='</div>'});
  h+=syncLine();
  $('#app').innerHTML=J(h);
  if($('#login'))$('#login').onclick=login;
  document.querySelectorAll('.les').forEach(b=>b.onclick=()=>openLesson(b.dataset.id));
  if($('#rv'))$('#rv').onclick=()=>start('review',due[0]);
  $('#par').onclick=parent;
}
function parent(){
  const days=Object.keys(D.log).sort().slice(-14).reverse();
  let h=`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">부모 화면</div></div><div class="card"><h2>최근 날짜별</h2>`+(days.length?'<table>'+days.map(d=>`<tr><td>${d.slice(5)}</td><td>${D.log[d].n}문제</td><td>첫 시도 ${Math.round(D.log[d].ok/D.log[d].n*100)}%</td></tr>`).join('')+'</table>':'<p class="sub">아직 기록이 없어요.</p>')+'</div>';
  h+='<div class="card"><h2>강별 기록</h2><table>';
  ORDER.forEach(id=>{const r=D.L[id];if(!r||!r.n)return;const weak=Object.entries(r.g).filter(([g,v])=>v.n>=3&&v.ok/v.n<0.7).map(([g])=>{const G=BY[id].gens.find(x=>x.id===g);return G?G.name:g});
    h+=`<tr><td><b>${num(id)}</b> ${esc(name(id))}</td><td>${r.pass?'✅':'…'}</td><td>${r.n}문제 · ${Math.round(r.ok/r.n*100)}%</td><td>시험 ${r.tests.map(t=>t.s+'/'+t.t).join(', ')||'-'}</td><td class="weak">${weak.length?'약함: '+esc(weak.join(', ')):''}</td></tr>`});
  h+='</table><p class="sub">퍼센트는 "첫 번째에 맞힌" 비율이에요. 힌트·쪼개기 뒤에 맞힌 건 틀린 것으로 셉니다.</p></div><div class="card"><h2>기록 지우기</h2><p class="sub">이 기기에 저장된 진도와 기록을 모두 지워요.</p><button class="btn light" id="rs">모두 지우기</button></div>';
  $('#app').innerHTML=J(h);$('#home').onclick=goHome;
  let armed=false;$('#rs').onclick=()=>{if(!armed){armed=true;$('#rs').textContent='정말 지울까요? 한 번 더 누르면 지워져요';return}D={L:{},log:{},v:1};save();goHome()};
}
/* ─── 가족 앱으로 기록 보내기 (Firestore progress/kgram_{이메일}) ─── */
let FB=null,ME='',ROLE='',pushT=0,synced=false;
function canSync(){return FB&&ME&&ROLE&&ROLE!=='admin'}
function summary(){
  const lessons=ORDER.filter(id=>D.L[id]&&(D.L[id].n||D.L[id].pass||D.L[id].vid)).map(id=>{const r=D.L[id];
    const weak=Object.entries(r.g||{}).filter(([g,v])=>v.n>=3&&v.ok/v.n<0.7).map(([g])=>{const G=BY[id].gens.find(x=>x.id===g);return G?G.name:g});
    return {id,t:num(id)+' '+name(id),pass:!!r.pass,n:r.n||0,ok:r.ok||0,tests:(r.tests||[]).slice(-3).map(t=>t.s+'/'+t.t),weak,due:r.due||'',vid:r.vid||''}});
  const cur=ORDER.find(id=>unlocked(id)&&!(D.L[id]&&D.L[id].pass));const days={};Object.keys(D.log).sort().slice(-21).forEach(d=>days[d]=D.log[d]);
  return {kid:ME,at:Date.now(),cur:cur?num(cur)+' '+name(cur):'모두 통과',dueN:dueList().length,days,lessons,raw:JSON.stringify(D)};
}
function push(){if(!canSync()||!synced)return;clearTimeout(pushT);pushT=setTimeout(()=>{FB.FS.setDoc(FB.FS.doc(FB.db,'progress','kgram_'+ME),summary()).catch(e=>console.warn('kgram save',e&&e.code))},1500)}
const totalN=x=>Object.values((x&&x.L)||{}).reduce((a,r)=>a+(r.n||0),0);
async function pull(){try{const s=await FB.FS.getDoc(FB.FS.doc(FB.db,'progress','kgram_'+ME));if(s.exists()&&s.data().raw){const R=JSON.parse(s.data().raw);if(totalN(R)>totalN(D)){D=R;try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}}}}catch(e){console.warn('kgram load',e&&e.code)}synced=true;push();if(!S)goHome()}
function syncLine(){if(!FB)return '';if(!ME)return `<div class="sync">부모님 가족 앱에서 기록을 보려면 <button class="back" id="login">가족 계정으로 로그인</button></div>`;
  if(ROLE==='admin')return `<div class="sync">부모 계정(${esc(ME)})이라 기록을 보내지 않아요. 지호 계정에서 풀어야 가족 앱에 기록이 가요.</div>`;
  if(!ROLE)return `<div class="sync">${esc(ME)} 계정은 가족 목록에 없어요.</div>`;return `<div class="sync">☁️ 기록이 가족 앱으로 저장돼요 (${esc(ME)})</div>`}
async function login(){try{await FB.AU.signInWithPopup(FB.auth,new FB.AU.GoogleAuthProvider())}catch(e){console.warn(e)}}
(async()=>{const cfg=window.firebaseConfig;if(!cfg||!cfg.apiKey)return;try{const V='https://www.gstatic.com/firebasejs/10.12.2/';const A=await import(V+'firebase-app.js'),AU=await import(V+'firebase-auth.js'),FS=await import(V+'firebase-firestore.js');
  const app=A.initializeApp(cfg);FB={AU,FS,auth:AU.getAuth(app),db:FS.getFirestore(app)};
  AU.onAuthStateChanged(FB.auth,async u=>{ME=u?(u.email||'').toLowerCase():'';ROLE='';synced=false;
    if(ME){try{const m=await FS.getDoc(FS.doc(FB.db,'members',ME));ROLE=m.exists()?(m.data().role||'kid'):''}catch(e){ROLE=''}}
    if(canSync())await pull();else if(!S)goHome()})}catch(e){console.warn('firebase',e)}})();
window.KGAPP={cur:()=>S&&S.cur,D:()=>D,start,goHome,BY,ORDER,gen};
goHome();
})();
