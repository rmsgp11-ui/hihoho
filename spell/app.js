// 지호 맞춤법 끝까지 — 틀린 낱말은 쪼개 묻고, 다른 문장으로 다시, 3일 연속 맞혀야 졸업
(function(){
const F=window.SPF,BANK=window.SPW;
const KEY='spell-v1',ACT_MAX=15,PROBE=5,INT=[7,21,60,120],NEED=3,BOSS=3;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>fmt(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return fmt(d)};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const cleanS=s=>clean(String(s||'').replace(/[.,!?~…"'“”‘’]/g,' '));

/* ─── 저장 ─── */
let D;try{D=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(!D||!D.items)D={items:{},custom:[],log:{},v:1};
D.custom=D.custom||[];D.log=D.log||{};
const words=()=>BANK.concat(D.custom);
const W=id=>words().find(x=>x.id===id);
function rec(id){let r=D.items[id];if(!r){const w=W(id);r=D.items[id]={st:w&&(w.start||w.cu)?'act':'new',k:0,miss:0,hit:0,last:'',due:'',lv:0,wr:[],si:0}}return r}
words().forEach(w=>rec(w.id));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}push()};

/* ─── 한글 쪼개기 (어디가 틀렸나) ─── */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const jamo=ch=>{const c=ch.charCodeAt(0)-0xAC00;if(c<0||c>11171)return null;return[CHO[Math.floor(c/588)],JUNG[Math.floor(c%588/28)],JONG[c%28]]};
function why(wrong,right){ // 같은 길이면 글자마다 비교해서 무엇이 다른지
  const a=[...wrong],b=[...right];
  if(a.join('').replace(/ /g,'')===b.join('').replace(/ /g,''))return '글자는 맞았는데 <b>띄어쓰기</b>가 틀렸어요.';
  if(a.length!==b.length)return '';
  const out=[];for(let i=0;i<a.length;i++){if(a[i]===b[i])continue;const x=jamo(a[i]),y=jamo(b[i]);
    if(!x||!y){out.push(`'${esc(a[i])}' → '${esc(b[i])}'`);continue}
    const p=[];if(x[0]!==y[0])p.push(`첫소리 ${x[0]} → <b>${y[0]}</b>`);if(x[1]!==y[1])p.push(`<b>${x[1]}</b>가 아니라 <b>${y[1]}</b>`);if(x[2]!==y[2])p.push(y[2]?(x[2]?`받침 ${x[2]} → <b>${y[2]}</b>`:`받침 <b>${y[2]}</b>이 빠졌어요`):`받침 ${x[2]}은 없어요`);
    out.push(`'${esc(a[i])}' → '<b>${esc(b[i])}</b>' (${p.join(', ')})`)}
  return out.join('<br>');
}
function mark(wrong,right){ // 틀린 글자에 빨간 표시
  const a=[...wrong],b=[...right];if(a.length!==b.length)return `<s>${esc(wrong)}</s>`;
  return a.map((c,i)=>c===b[i]?esc(c):`<span class="bad">${c===' '?'␣':esc(c)}</span>`).join('');
}
function markR(wrong,right){const a=[...wrong],b=[...right];if(a.length!==b.length)return esc(right);return b.map((c,i)=>c===a[i]?esc(c):`<span class="good">${c===' '?'␣':esc(c)}</span>`).join('')}

/* ─── 소리 ─── */
let VO=null;const hasTTS=()=>'speechSynthesis' in window;
function pickVoice(){if(!hasTTS())return;const v=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang));VO=v.find(x=>/google/i.test(x.name))||v[0]||null}
if(hasTTS()){pickVoice();speechSynthesis.onvoiceschanged=pickVoice}
function say(t){if(!hasTTS())return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';if(VO)u.voice=VO;u.rate=0.8;speechSynthesis.speak(u)}catch(e){}}

/* ─── 오늘 목록 ─── */
const sentOf=(w,i)=>{const s=(w.s&&w.s.length?w.s:['{}']);return s[((i||0)%s.length+s.length)%s.length].replace('{}',w.a)};
function buildToday(){
  const t=today();if(D.td&&D.td.d===t)return D.td;
  const act=words().filter(w=>rec(w.id).st==='act').sort((x,y)=>rec(y.id).miss-rec(x.id).miss);
  const rev=words().filter(w=>{const r=rec(w.id);return (r.st==='grad'||r.st==='known')&&r.due&&r.due<=t});
  let q=act.map(w=>({id:w.id,kind:'first'}));
  act.filter(w=>rec(w.id).miss>=BOSS).forEach(w=>q.push({id:w.id,kind:'boss'}));
  rev.forEach(w=>q.push({id:w.id,kind:'first'}));
  const room=Math.max(0,Math.min(PROBE,ACT_MAX-act.length));
  const fresh=pickFresh(room);fresh.forEach(w=>q.push({id:w.id,kind:'first'}));
  // 같은 낱말이 붙어 나오지 않게 섞기 (첫 문제는 실제로 틀린 말부터)
  q=spread(q);
  D.td={d:t,q,pos:0,clear:{},first:{},n:0,ok:0,total:q.length};save();return D.td;
}
function addToToday(id){const T=D.td;if(!T||T.d!==today()||T.q.some(x=>x.id===id&&x.kind!=='again'))return;T.q.splice(Math.min(T.pos+(S?1:0),T.q.length),0,{id,kind:'first'});T.done=0}
function pickFresh(n){ // 가족이 고르게 섞이도록
  const pool=words().filter(w=>rec(w.id).st==='new');const by={};pool.forEach(w=>(by[w.f]=by[w.f]||[]).push(w));
  const fams=Object.keys(by);const out=[];let i=0;while(out.length<n&&fams.some(f=>by[f].length)){const f=fams[i++%fams.length];if(by[f].length)out.push(by[f].shift())}return out;
}
function spread(q){const out=[];const rest=q.slice();while(rest.length){let i=rest.findIndex(x=>!out.length||x.id!==out[out.length-1].id);if(i<0)i=0;out.push(rest.splice(i,1)[0])}
  // boss 두 번째는 첫 번째와 최소 3칸 떨어지게
  for(let i=0;i<out.length;i++){if(out[i].kind!=='boss')continue;const j=out.findIndex(x=>x.id===out[i].id&&x.kind==='first');if(j>i||i-j<3){const it=out.splice(i,1)[0];out.push(it)}}
  return out}

/* ─── 문제 고르기 ─── */
let S=null; // {mode:'day'|'free', cur:{...}}
function qType(id,kind){const r=rec(id);if(kind==='again')return 'blank';if(r.st==='grad'||r.st==='known')return 'dict';if(r.st==='act'&&r.k>=2)return 'dict';return 'blank'}
function nextQ(){
  if(S.mode==='day'){const T=D.td;
    while(T.pos<T.q.length){const it=T.q[T.pos];if(rec(it.id).st==='off'||!W(it.id)){T.pos++;continue}if(it.kind!=='again'&&T.first[it.id+(it.kind==='boss'?'#b':'')]!=null){T.pos++;continue}break}
    if(T.pos>=T.q.length){T.done=1;D.log[T.d]=Object.assign(D.log[T.d]||{n:0,ok:0},{done:1});save();return dayDone()}
    const it=T.q[T.pos];return ask(it.id,it.kind)}
  // 끝없이 더: 틀린 횟수가 많을수록 자주
  const pool=words().filter(w=>{const r=rec(w.id);return r.st==='act'||(r.miss>0&&r.st!=='off')});
  if(!pool.length)return home();
  if(S.queue&&S.queue.length&&S.queue[0].at<=S.n){const it=S.queue.shift();return ask(it.id,'again')}
  const wt=pool.map(w=>rec(w.id).miss+1+(w.id===S.lastId?-100:0)).map(x=>Math.max(x,0.01));let t=Math.random()*wt.reduce((a,b)=>a+b,0);let k=0;for(;k<pool.length-1;k++){t-=wt[k];if(t<=0)break}
  ask(pool[k].id,'free');
}
function ask(id,kind){
  const w=W(id),r=rec(id);if(!w){if(S.mode==='day')D.td.pos++;return nextQ()}
  r.si=(r.si||0)+1;const sent=sentOf(w,r.si);
  S.cur={id,kind,type:qType(id,kind),sent,step:'main'};S.lastId=id;S.n=(S.n||0)+1;
  drawQ();
}

/* ─── 화면: 문제 ─── */
function headH(){
  let p='';if(S.mode==='day'){const T=D.td;const done=T.q.filter((x,i)=>x.kind!=='again'&&T.first[x.id+(x.kind==='boss'?'#b':'')]!=null).length;const all=T.q.filter(x=>x.kind!=='again').length;
    p=`<div class="bar"><i style="width:${Math.round(done/Math.max(all,1)*100)}%"></i></div><div class="pt">오늘 낱말 ${done}/${all} · 틀린 건 맞힐 때까지 다시 나와요${T.q.length-T.pos>0&&T.q.slice(T.pos).some(x=>x.kind==='again')?` · 🔁 다시 볼 것 ${T.q.slice(T.pos).filter(x=>x.kind==='again').length}개`:''}</div>`}
  else p=`<div class="pt">끝없이 더 · 푼 문제 ${S.free||0}개 · 틀린 적 많은 말이 더 자주 나와요</div>`;
  return `<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">${S.mode==='day'?'오늘의 받아쓰기':'끝없이 더'}</div></div>${p}`;
}
function blankSent(sent,a){const i=sent.indexOf(a);return esc(sent.slice(0,i))+`<span class="blank">${'○'.repeat(Math.max(2,[...a.replace(/ /g,'')].length))}</span>`+esc(sent.slice(i+a.length))}
function drawQ(){
  const c=S.cur,w=W(c.id),r=rec(c.id);
  let tag='';if(c.kind==='again')tag='<div class="lab sib">🔁 다른 문장으로 다시</div>';else if(c.kind==='boss')tag='<div class="lab boss">🔥 끝판왕 — 자꾸 틀린 말, 한 번 더</div>';else if(r.st==='new')tag='<div class="lab">🆕 새 낱말 확인</div>';else if(r.st==='grad'||r.st==='known')tag='<div class="lab ok">🎓 졸업한 말 다시 확인</div>';
  const dots=r.st==='act'?`<div class="dots" title="3일 연속 맞히면 졸업">${[0,1,2].map(i=>i<r.k?'●':'○').join('')} <small>졸업까지 ${NEED-r.k}일</small></div>`:'';
  let body;
  if(c.type==='dict'){
    body=`<div class="qp">🎧 문장 통째 받아쓰기 <small>띄어쓰기까지 정확하게!</small></div>
    <div class="nav c"><button class="btn light" id="sp">🔊 다시 듣기</button><button class="btn light" id="sl">🐢 천천히</button></div>
    ${hasTTS()?'':`<div class="sent peek" id="pk">${esc(c.sent)}</div><div class="sub">소리가 안 나는 기기예요. 5초 동안 보고 기억해서 써요.</div>`}
    <textarea id="in" rows="2" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="들은 문장을 그대로 써요"></textarea>`;
  }else{
    body=`<div class="qp">🎧 듣고 빈칸에 들어갈 말을 써요</div><div class="sent">${blankSent(c.sent,w.a)}</div>
    <div class="nav c"><button class="btn light" id="sp">🔊 다시 듣기</button></div>
    ${hasTTS()?'':`<div class="sub">소리: [${esc(w.w[0]||w.a)}] 처럼 들리는 말</div>`}
    <input id="in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="빈칸에 들어갈 말">`;
  }
  $('#app').innerHTML=headH()+`<div class="card q">${tag}${dots}${body}<div class="nav c"><button class="btn" id="ck">확인</button></div><div id="fb"></div></div>`;
  $('#home').onclick=home;
  const speak=(slow)=>{if(c.type==='dict'){say(c.sent);}else say(c.sent)};
  $('#sp').onclick=()=>speak();if($('#sl'))$('#sl').onclick=()=>{if(!hasTTS())return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(c.sent);u.lang='ko-KR';if(VO)u.voice=VO;u.rate=0.55;speechSynthesis.speak(u)};
  if($('#pk'))setTimeout(()=>{const p=$('#pk');if(p)p.textContent='(이제 기억해서 써요)'},5000);
  setTimeout(()=>speak(),250);
  const inp=$('#in');inp.focus({preventScroll:true});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();check()}});
  $('#ck').onclick=check;
}
function check(){
  const c=S.cur,w=W(c.id);const v=$('#in').value;if(!clean(v))return;
  let ok,mine,right;
  if(c.type==='dict'){mine=cleanS(v);right=cleanS(c.sent);ok=mine===right}
  else{mine=clean(v);right=w.a;ok=mine===right}
  $('#in').disabled=true;$('#ck').disabled=true;
  if(ok)return onRight();
  onWrong(mine,right);
}
function result(first,ok,typed){ // 기록
  const c=S.cur,r=rec(c.id),w=W(c.id),t=today();
  const L=D.log[t]||(D.log[t]={n:0,ok:0});L.n++;if(ok)L.ok++;
  if(!ok){r.miss++;r.wr=[{d:t,v:typed}].concat(r.wr||[]).slice(0,5)}else r.hit++;
  if(first&&S.mode==='day'){const T=D.td;T.first[c.id+(c.kind==='boss'?'#b':'')]=ok?1:0;T.n++;if(ok)T.ok++;
    if(c.kind==='first'&&r.last!==t){const gap=r.last?Math.round((new Date(t+'T12:00:00')-new Date(r.last+'T12:00:00'))/864e5):0;if(r.st==='act'&&gap>2)r.k=0;r.last=t;
      if(r.st==='new'){if(ok){r.st='known';r.lv=1;r.due=addDays(t,14)}else{r.st='act';r.k=0}}
      else if(r.st==='act'){if(ok){r.k++;if(r.k>=NEED){r.st='grad';r.lv=0;r.due=addDays(t,INT[0]);r.gd=t;S.grad=(S.grad||[]).concat(w.a)}}else r.k=0}
      else if(r.st==='grad'||r.st==='known'){if(ok){r.lv=Math.min((r.lv||0)+1,INT.length-1);r.due=addDays(t,INT[r.lv])}else{r.st='act';r.k=0}}
    }else if(c.kind==='boss'&&!ok&&r.st==='act')r.k=0;
  }
  save();
}
function onRight(){
  const c=S.cur,r=rec(c.id),w=W(c.id);
  if(c.step==='main'){
    const first=c.kind!=='again';result(first,true,'');
    if(S.mode==='free')S.free=(S.free||0)+1;
    if(c.kind==='again'&&S.mode==='day'){const T=D.td;T.clear[c.id]=(T.clear[c.id]||0)+1;if(T.clear[c.id]<2)requeue(c.id,3)}
    const extra=c.kind==='again'&&S.mode==='day'?(D.td.clear[c.id]>=2?'<br><small>두 번 연속 맞혔어요. 오늘은 통과!</small>':'<br><small>한 번 더 맞히면 오늘 통과!</small>'):'';
    const gd=r.st==='grad'&&r.gd===today()&&c.kind==='first'?'<br><b>🎓 3일 연속 성공 — 졸업!</b>':'';
    fb('ok',`⭕ 정답! <b>${esc(w.a)}</b>${r.st==='act'&&c.kind==='first'?` · 졸업까지 ${NEED-r.k}일`:''}${gd}${extra}`,'다음 ▶',advance);return}
}
function requeue(id,gap){
  if(S.mode==='day'){const T=D.td;const at=Math.min(T.pos+1+gap,T.q.length);T.q.splice(at,0,{id,kind:'again'})}
  else{S.queue=S.queue||[];S.queue.push({id,at:S.n+gap})}
}
function advance(){if(S.mode==='day')D.td.pos++;save();nextQ()}
function fb(cls,html,btn,fn){$('#fb').innerHTML=`<div class="fb ${cls}">${html}</div>`+(btn?`<div class="nav c"><button class="btn" id="nx">${btn}</button></div>`:'');if(btn){$('#nx').onclick=fn;setTimeout(()=>{const b=$('#nx');if(b)b.focus({preventScroll:true})},50);$('#fb').scrollIntoView({block:'nearest',behavior:'smooth'})}}

/* ─── 틀렸을 때: 비교 → 원리 → 쪼개 묻기 → 가리고 쓰기 → 다른 문장으로 다시 ─── */
function onWrong(mine,right){
  const c=S.cur,w=W(c.id);
  result(c.kind!=='again',false,mine);
  if(c.kind==='again'&&S.mode==='day')D.td.clear[c.id]=0;
  requeue(c.id,2);save();
  if(S.mode==='free')S.free=(S.free||0)+1;
  // 받아쓰기 문장에서 목표 낱말은 맞고 다른 곳만 틀린 경우도 보여 줌
  c.typed=mine;c.right=right;
  compare();
}
function compare(){
  const c=S.cur,w=W(c.id),f=F[w.f]||F.etc;
  const wh=why(c.typed,c.right);
  const h=`<div class="cmp"><div><span class="k">내가 쓴 것</span><div class="mine">${mark(c.typed,c.right)}</div></div><div><span class="k">바른 것</span><div class="right">${markR(c.typed,c.right)}</div></div></div>
  ${wh?`<div class="why">${wh}</div>`:''}
  <div class="rule"><b>📌 ${esc(f.n)}</b><br>${esc(f.r)}${w.tip?`<br><span class="tip">💡 ${esc(w.tip)}</span>`:''}</div>`;
  fb('try','❌ 아까워요! 어디가 다른지 봐요.'+h,'쪼개서 확인하기 ▶',()=>{c.subs=subsFor(w,c.typed);c.si=0;sub()});
}
function synPick(w,wrong){ // 틀린 글자 한 칸 고르기
  const a=[...w.a],b=[...(wrong||'')];if(a.length!==b.length)return null;const i=a.findIndex((ch,k)=>ch!==b[k]);if(i<0)return null;
  const shown=a.map((ch,k)=>k===i?'□':ch).join('');return {p:`□에 들어갈 글자는?<br><span class="big2">${esc(shown)}</span>`,o:[a[i],b[i]],a:a[i]};
}
function subsFor(w,typed){
  const wr=(w.w.includes(typed)?typed:null)||w.w[0]||typed;const out=[];
  if(w.f==='e'){out.push({p:"'제(題)' 가족이 모였어요. 이 중 <b>잘못 쓴 것</b> 하나는?",o:['문제','숙제','주제',wr===w.a?'문재':wr].filter((x,i,a)=>a.indexOf(x)===i),a:wr===w.a?'문재':wr});const s=synPick(w,wr);if(s)out.push(s)}
  else if(w.f==='ui'&&w.root){out.push({p:`'${esc(w.a)}'의 뿌리 말(원래 모양)은?`,o:[w.root[0],w.root[1]],a:w.root[0]});out.push({p:`뿌리 말이 '${esc(w.root[0])}'니까 → ?`,o:[w.a,wr],a:w.a})}
  else if(w.f==='ui'){const s=synPick(w,wr);if(s){s.p='소리는 [ㅣ]·[ㅡ]처럼 들려도 글자는 ㅢ!<br>'+s.p;out.push(s)}}
  else if(w.f==='doe'&&w.hh){const blank=w.a.includes('돼')?w.a.replace('돼','□'):w.a.replace('되','□');
    out.push({p:`'${esc(blank)}'의 □ 자리에 '하'와 '해'를 넣어 봐요. 어느 쪽이 자연스러워요?`,o:[w.hh[0],w.hh[1]],a:w.hh[0]});
    out.push({p:`'${esc(w.hh[0])}'가 자연스러우니까 → ?<br><small>하 → 되, 해 → 돼</small>`,o:[w.a,wr],a:w.a})}
  else if(w.f==='link'&&w.root){out.push({p:`'${esc(w.a)}'의 뿌리 말(원래 모양)은?`,o:[w.root[0],w.root[1]],a:w.root[0]});out.push({p:`'${esc(w.root[0])}'의 받침을 그대로 살려서 쓰면?`,o:[w.a,wr],a:w.a})}
  else if(w.f==='ank'&&w.full){out.push({p:`줄이기 전 말로 바꿔 봐요: '${esc(w.full)}'<br>'아니하' → '않', '아니' → '안'. 그러면?`,o:[w.a,wr],a:w.a})}
  else if(w.f==='sp'){out.push({p:'어디를 띄어 쓸까요?',o:[w.a].concat(w.w.slice(0,3)),a:w.a})}
  else{const s=synPick(w,wr);if(s)out.push(s);else out.push({p:'바른 것은?',o:[w.a].concat(w.w.slice(0,2)),a:w.a})}
  if(!out.length)out.push({p:'바른 것은?',o:[w.a,wr],a:w.a});
  out.forEach(q=>{q.o=shuf(q.o.filter((x,i,a)=>x&&a.indexOf(x)===i))});
  return out;
}
function sub(){
  const c=S.cur,w=W(c.id),q=c.subs[c.si];
  $('#app').innerHTML=headH()+`<div class="card q"><div class="lab">🔎 쪼개서 확인 ${c.si+1}/${c.subs.length}</div><div class="qp">${q.p}</div><div class="opts">${q.o.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="fb"></div></div>`;
  $('#home').onclick=home;
  $$('.opt').forEach(b=>b.onclick=()=>{const v=q.o[+b.dataset.i];$$('.opt').forEach(x=>x.disabled=true);
    if(v===q.a){b.classList.add('ok');fb('ok','⭕ 맞아요!','다음 ▶',nextSub)}
    else{b.classList.add('no');$$('.opt').find(x=>q.o[+x.dataset.i]===q.a).classList.add('ok');c.subMiss=(c.subMiss||0)+1;fb('show',`정답은 「${esc(q.a)}」. 다시 한 번 골라 봐요.`,'다시 ▶',()=>{q.o=shuf(q.o);sub()})}});
}
function nextSub(){const c=S.cur;c.si++;if(c.si<c.subs.length)return sub();hide()}
function hide(){ // 가리고 다시 쓰기 (맞을 때까지)
  const c=S.cur,w=W(c.id);
  $('#app').innerHTML=headH()+`<div class="card q"><div class="lab">✍️ 가리고 다시 쓰기</div><div class="qp">이제 안 보고 바르게 써 봐요.</div><div class="sent">${blankSent(c.sent,w.a)}</div><div class="nav c"><button class="btn light" id="sp">🔊 듣기</button></div><input id="in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="바른 말"><div class="nav c"><button class="btn" id="ck">확인</button></div><div id="fb"></div></div>`;
  $('#home').onclick=home;$('#sp').onclick=()=>say(c.sent);
  const inp=$('#in');inp.focus({preventScroll:true});
  const go=()=>{const v=clean(inp.value);if(!v)return;inp.disabled=true;$('#ck').disabled=true;
    if(v===w.a){
      fb('ok',`⭕ 좋아요! <b>${esc(w.a)}</b><br><small>잊지 않게 조금 뒤에 <b>다른 문장으로</b> 다시 나와요. 두 번 연속 맞혀야 오늘 통과.</small>`,'다음 ▶',advance)}
    else{c.typed=v;c.right=w.a;const t=today();const r=rec(c.id);r.wr=[{d:t,v}].concat(r.wr||[]).slice(0,5);save();
      fb('try',`❌ 아직이에요.<div class="cmp"><div><span class="k">내가 쓴 것</span><div class="mine">${mark(v,w.a)}</div></div><div><span class="k">바른 것</span><div class="right">${markR(v,w.a)}</div></div></div>`,'다시 쓰기 ▶',hide)}};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();go()}});$('#ck').onclick=go;
}

/* ─── 오늘 끝 ─── */
function dayDone(){
  const T=D.td;const g=S.grad||[];
  const missed=Object.keys(T.first).filter(k=>T.first[k]===0).map(k=>W(k.replace('#b','')).a);
  $('#app').innerHTML=`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">오늘의 받아쓰기</div></div>
  <div class="card center"><div class="big">✅</div><h2>오늘 받아쓰기 끝!</h2><p>처음에 바로 맞힌 것 <b>${T.ok}/${T.n}</b></p>
  ${g.length?`<p>🎓 졸업: <b>${g.map(esc).join(', ')}</b></p>`:''}
  ${missed.length?`<p class="sub">오늘 틀린 말(내일 또 나와요): ${[...new Set(missed)].map(esc).join(', ')}</p>`:''}
  <div class="nav c col"><button class="btn light" id="fr">🔥 끝없이 더 하기</button><button class="btn light" id="b0">처음 화면</button></div></div>`;
  $('#home').onclick=home;$('#b0').onclick=home;$('#fr').onclick=()=>{S={mode:'free',n:0};nextQ()};
}

/* ─── 처음 화면 ─── */
function home(){
  if(hasTTS())try{speechSynthesis.cancel()}catch(e){}
  S=null;mergeRemote();const T=buildToday();const lg=D.log[today()]||{n:0,ok:0};
  const all=words().filter(w=>rec(w.id).st!=='off');
  const act=all.filter(w=>rec(w.id).st==='act'),grad=all.filter(w=>rec(w.id).st==='grad');
  const left=T.q.filter(x=>x.kind!=='again'&&T.first[x.id+(x.kind==='boss'?'#b':'')]==null).length;
  let h=`<div class="top"><div class="tt big1">맞춤법 끝까지<small>틀린 말은 맞힐 때까지, 3일 연속 맞혀야 졸업</small></div><button class="back" id="par">부모</button></div>
  <div class="today">오늘 ${lg.n}문제 · 처음에 맞힘 ${lg.n?Math.round(lg.ok/lg.n*100):0}%</div>`;
  if(!T.done)h+=`<div class="card due center"><div class="big">✏️</div><h2>오늘의 받아쓰기</h2><p>${left?`남은 낱말 <b>${left}개</b>`:'틀린 것 다시 보기만 남았어요'}</p><button class="btn" id="go">${T.pos?'이어서 하기':'시작'}</button></div>`;
  else h+=`<div class="card center"><div class="big">✅</div><h2>오늘 받아쓰기 끝!</h2><p class="sub">처음에 바로 맞힌 것 ${T.ok}/${T.n}</p><button class="btn light" id="fr">🔥 끝없이 더 하기</button></div>`;
  h+=`<div class="card"><h2>공부 중인 말 ${act.length}개</h2>${act.length?'<div class="chips">'+act.sort((a,b)=>rec(b.id).miss-rec(a.id).miss).map(w=>{const r=rec(w.id);return `<span class="chip${r.miss>=BOSS?' hot':''}">${r.miss>=BOSS?'🔥':''}${esc(w.a)} <i>${'●'.repeat(r.k)}${'○'.repeat(NEED-r.k)}</i></span>`}).join('')+'</div>':'<p class="sub">공부 중인 말이 없어요.</p>'}
  <p class="sub">그날 처음 나왔을 때 바로 맞히면 동그라미가 하나씩 채워져요. 3개 다 채우면 졸업, 한 번이라도 틀리면 처음부터예요.</p></div>`;
  if(grad.length)h+=`<div class="card"><h2>🎓 졸업한 말 ${grad.length}개</h2><div class="chips">${grad.map(w=>`<span class="chip done">${esc(w.a)}</span>`).join('')}</div><p class="sub">7일·21일·60일 뒤에 다시 확인해요. 그때 틀리면 다시 공부 중으로.</p></div>`;
  h+=syncLine();
  $('#app').innerHTML=h;
  if($('#go'))$('#go').onclick=()=>{S={mode:'day',n:0};nextQ()};
  if($('#fr'))$('#fr').onclick=()=>{S={mode:'free',n:0};nextQ()};
  $('#par').onclick=gate;if($('#login'))$('#login').onclick=login;
}

/* ─── 부모 화면 ─── */
function gate(){
  if(ROLE==='admin')return parent();
  const a=23+Math.floor(Math.random()*40),b=17+Math.floor(Math.random()*30);
  $('#app').innerHTML=`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">부모 확인</div></div><div class="card center"><p>${a} × ${b} = ?</p><input id="pin" inputmode="numeric" autocomplete="off"><div class="nav c"><button class="btn" id="ok">확인</button></div></div>`;
  $('#home').onclick=home;const go=()=>{if(+$('#pin').value===a*b)parent();else home()};$('#ok').onclick=go;$('#pin').onkeydown=e=>{if(e.key==='Enter')go()};$('#pin').focus();
}
function famGuess(a,w){if(w&&[...a].length===[...w].length){const d=[...a].map((c,i)=>[jamo(c),jamo([...w][i])]).filter(([x,y])=>x&&y&&x.join()!==y.join());if(d.length===1){const [x,y]=d[0];if(x[0]!==y[0]||x[2]!==y[2])return x[1]==='ㅢ'||y[1]==='ㅢ'?'ui':(/[돼되됐]/.test(a)?'doe':(x[1]===y[1]?'etc':'etc'));if((x[1]==='ㅔ'&&y[1]==='ㅐ')&&/제/.test(a))return 'e'}}const s=a+(w||'');if(/[돼되됐됬]/.test(s))return 'doe';if(/ㅢ|[의늬희띄씌]/.test(s)||[...a].some(ch=>{const j=jamo(ch);return j&&j[1]==='ㅢ'}))return 'ui';if(/제/.test(a)&&/재/.test(w||''))return 'e';if(/[않안]/.test(s))return 'ank';if(a.replace(/ /g,'')===(w||'').replace(/ /g,''))return 'sp';
  if([...a].some(ch=>{const j=jamo(ch);return j&&(j[1]==='ㅐ'||j[1]==='ㅔ')}))return 'ae';return 'etc'}
let PV=null; // 부모 계정일 때 보는 아이 데이터
function parent(){
  const V=PV||D;const ws=BANK.concat(V.custom||[]);const R=id=>(V.items||{})[id]||{st:'new',k:0,miss:0,wr:[]};
  const rows=st=>ws.filter(w=>R(w.id).st===st).sort((a,b)=>R(b.id).miss-R(a.id).miss);
  const row=w=>{const r=R(w.id);return `<tr><td><b>${esc(w.a)}</b>${w.cu?' <span class="lab">부모 추가</span>':''}<div class="sub">${esc((F[w.f]||F.etc).n)}</div></td><td>${r.st==='act'?'●'.repeat(r.k)+'○'.repeat(NEED-r.k):r.st==='grad'?'🎓 '+(r.due||'').slice(5):r.st==='known'?'알아요':''}</td><td class="${r.miss>=BOSS?'weak':''}">틀림 ${r.miss||0}</td><td class="sub">${(r.wr||[]).slice(0,3).map(x=>esc(x.v)).join(' · ')}</td><td>${r.st!=='act'?`<button class="mini" data-act="on" data-id="${w.id}">공부시키기</button>`:''}${r.st!=='off'?`<button class="mini" data-act="off" data-id="${w.id}">빼기</button>`:''}</td></tr>`};
  const days=Object.keys(V.log||{}).sort().slice(-14).reverse();
  let h=`<div class="top"><button class="back" id="home">‹ 처음</button><div class="tt">부모 화면${PV?`<small>${esc(KNAME||KID)} 기록 (가족 앱에 저장된 것)</small>`:''}</div></div>`;
  if(ROLE==='admin'&&KIDS.length>1)h+=`<div class="nav c">${KIDS.map(k=>`<button class="btn ${k.e===KID?'':'light'}" data-kid="${esc(k.e)}">${esc(k.n)}</button>`).join('')}</div>`;
  h+=`<div class="card"><h2>➕ 틀린 말 넣기</h2><p class="sub">지호가 쪽지·일기·숙제에서 틀린 말을 넣으면 바로 '공부 중'이 되고, 3일 연속 맞힐 때까지 매일 나와요.</p>
  <label>바른 말<input id="na" placeholder="예: 문제"></label><label>지호가 쓴 틀린 모양 (여러 개면 쉼표)<input id="nw" placeholder="예: 문재"></label>
  <label>예문 (선택, 바른 말이 들어간 짧은 문장)<input id="ns" placeholder="예: 수학 문제를 풀었다."></label>
  <label>원리<select id="nf">${Object.keys(F).map(k=>`<option value="${k}">${esc(F[k].n)}</option>`).join('')}</select></label><div class="sub" id="nfh">비워 두면 자동으로 골라요.</div>
  <div class="nav c"><button class="btn" id="add">넣기</button></div>
  <details><summary>한꺼번에 넣기</summary><p class="sub">한 줄에 하나씩 "틀린말>바른말". 예: 띠어>띄어</p><textarea id="bulk" rows="4"></textarea><div class="nav c"><button class="btn light" id="addb">한꺼번에 넣기</button></div></details><div id="am" class="sub"></div></div>`;
  h+=`<div class="card"><h2>🔥 공부 중 (틀린 횟수 많은 순)</h2><table>${rows('act').map(row).join('')||'<tr><td class="sub">없음</td></tr>'}</table><p class="sub">● = 그날 처음 나왔을 때 바로 맞힌 날. 3개면 졸업. 틀리면 0으로. 끝 칸은 최근에 실제로 쓴 틀린 답.</p></div>`;
  h+=`<div class="card"><h2>🎓 졸업 · 알아요</h2><table>${rows('grad').concat(rows('known')).map(row).join('')||'<tr><td class="sub">없음</td></tr>'}</table></div>`;
  h+=`<div class="card"><h2>날짜별</h2>${days.length?'<table>'+days.map(d=>{const L=V.log[d];return `<tr><td>${d.slice(5)}</td><td>${L.n}문제</td><td>처음 정답 ${L.n?Math.round(L.ok/L.n*100):0}%</td><td>${L.done?'✅ 오늘 분량 끝':'…'}</td></tr>`}).join('')+'</table>':'<p class="sub">아직 기록이 없어요.</p>'}</div>`;
  h+=`<details class="card"><summary>아직 안 나온 낱말 (${rows('new').length}개, 하루 ${PROBE}개씩 확인)</summary><table>${rows('new').map(row).join('')}</table></details>`;
  h+=`<details class="card"><summary>뺀 낱말 (${rows('off').length}개)</summary><table>${rows('off').map(row).join('')}</table></details>`;
  if(!PV)h+=`<div class="card"><h2>기록 지우기</h2><button class="btn light" id="rs">이 기기 기록 모두 지우기</button></div>`;
  $('#app').innerHTML=h;$('#home').onclick=home;
  $$('[data-kid]').forEach(b=>b.onclick=()=>{KID=b.dataset.kid;KNAME=(KIDS.find(k=>k.e===KID)||{}).n;loadKid().then(parent)});
  $('#na').oninput=$('#nw').oninput=()=>{const g=famGuess(clean($('#na').value),$('#nw').value);$('#nf').value=g;$('#nfh').textContent='자동: '+F[g].n+' (바꿀 수 있어요)'};
  $('#add').onclick=()=>{const a=clean($('#na').value),wr=$('#nw').value.split(',').map(clean).filter(Boolean),s=clean($('#ns').value);
    if(!a)return msg('바른 말을 써 주세요.');if(s&&!s.includes(a))return msg(`예문 안에 '${a}'가 그대로 들어가야 해요.`);
    addWords([{a,w:wr,s:s?[s.replace(a,'{}')]:[],f:$('#nf').value}]);};
  $('#addb').onclick=()=>{const L=$('#bulk').value.split('\n').map(x=>x.split('>').map(clean)).filter(x=>x.length===2&&x[0]&&x[1]);if(!L.length)return msg('"틀린말>바른말" 모양으로 써 주세요.');
    addWords(L.map(([w,a])=>({a,w:[w],s:[],f:famGuess(a,w)})))};
  $$('[data-act]').forEach(b=>b.onclick=()=>setSt(b.dataset.id,b.dataset.act));
  if($('#rs')){let armed=0;$('#rs').onclick=()=>{if(!armed){armed=1;$('#rs').textContent='정말요? 한 번 더 누르면 지워져요';return}D={items:{},custom:[],log:{},v:1};words().forEach(w=>rec(w.id));save();home()}}
}
function msg(t){$('#am').textContent=t}
async function addWords(list){
  const V=PV||D;const ex=BANK.concat(V.custom||[]);const added=[];
  list.forEach(n=>{const same=ex.find(w=>w.a===n.a);
    if(same){added.push({on:same.id,a:n.a,w:n.w});return}
    const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
    const nw={id,f:n.f,a:n.a,w:n.w.length?n.w:[n.a],s:n.s,cu:1,at:Date.now()};
    if(n.f==='doe'){const hh=n.a.includes('돼')?[n.a.replace('돼','해'),n.a.replace('돼','하')]:n.a.includes('되')?[n.a.replace('되','하'),n.a.replace('되','해')]:null;if(hh)nw.hh=hh}
    added.push(nw)});
  if(PV){ // 부모 계정: 아이 기기가 읽어 가도록 spellw 문서에
    const cur=await readW();added.forEach(x=>{if(x.on){cur.on=(cur.on||[]).concat(x.on);cur.extra=(cur.extra||[]).concat({id:x.on,w:x.w})}else cur.items.push(x)});
    try{await FB.FS.setDoc(FB.FS.doc(FB.db,'progress','spellw_'+KID),{...cur,at:Date.now()});msg(`넣었어요: ${added.map(x=>x.a).join(', ')} — 지호 기기에서 앱을 열면 들어가요.`);
      added.forEach(x=>{if(!x.on){PV.custom=(PV.custom||[]).concat(x);PV.items[x.id]={st:'act',k:0,miss:0,wr:[]}}else if(PV.items[x.on])PV.items[x.on].st='act'});setTimeout(parent,900)}
    catch(e){msg('저장이 막혔어요 ('+(e&&e.code||e)+'). 지호 기기의 부모 화면에서 넣어 주세요.')}return}
  added.forEach(x=>{if(x.on){const r=rec(x.on);r.st='act';r.k=0;const w=W(x.on);x.w.forEach(v=>{if(v&&!w.w.includes(v)&&w.cu)w.w.push(v)})}else{D.custom.push(x);const r=rec(x.id);r.st='act'}});
  added.forEach(x=>addToToday(x.on||x.id));save();pushW(added);
  msg(`넣었어요: ${added.map(x=>x.a).join(', ')}`);setTimeout(parent,900);
}
function setSt(id,act){
  if(PV){readW().then(cur=>{if(act==='off')cur.off=(cur.off||[]).concat(id);else{cur.on=(cur.on||[]).concat(id);cur.off=(cur.off||[]).filter(x=>x!==id)}
    return FB.FS.setDoc(FB.FS.doc(FB.db,'progress','spellw_'+KID),{...cur,at:Date.now()})}).then(()=>{if(PV.items[id])PV.items[id].st=act==='off'?'off':'act';else PV.items[id]={st:act==='off'?'off':'act',k:0,miss:0,wr:[]};parent()}).catch(e=>msg('저장이 막혔어요'));return}
  const r=rec(id);r.st=act==='off'?'off':'act';r.k=0;if(act!=='off')addToToday(id);save();parent();
}

/* ─── 가족 앱 연결 (Firestore) ─── */
let FB=null,ME='',ROLE='',KID='',KNAME='',KIDS=[],pushT=0,synced=false,REMOTE=null;
function canSync(){return FB&&ME&&ROLE&&ROLE!=='admin'}
function summary(){
  const ws=words();const act=ws.filter(w=>rec(w.id).st==='act').map(w=>{const r=rec(w.id);return {a:w.a,k:r.k,miss:r.miss,wr:(r.wr||[]).slice(0,3).map(x=>x.v)}}).sort((a,b)=>b.miss-a.miss);
  const days={};Object.keys(D.log).sort().slice(-21).forEach(d=>days[d]=D.log[d]);
  return {kid:ME,at:Date.now(),act,grad:ws.filter(w=>rec(w.id).st==='grad').map(w=>w.a),days,raw:JSON.stringify(D)};
}
function push(){if(!canSync()||!synced)return;clearTimeout(pushT);pushT=setTimeout(()=>{FB.FS.setDoc(FB.FS.doc(FB.db,'progress','spell_'+ME),summary()).catch(e=>console.warn('spell save',e&&e.code))},1500)}
async function readW(){try{const s=await FB.FS.getDoc(FB.FS.doc(FB.db,'progress','spellw_'+KID));if(s.exists()){const d=s.data();d.items=d.items||[];return d}}catch(e){}return {items:[]}}
function pushW(added){if(!canSync())return;KID=ME;readW().then(cur=>{added.forEach(x=>{if(x.on)cur.on=(cur.on||[]).concat(x.on);else if(!cur.items.some(y=>y.id===x.id))cur.items.push(x)});return FB.FS.setDoc(FB.FS.doc(FB.db,'progress','spellw_'+ME),{...cur,at:Date.now()})}).catch(e=>console.warn('spellw',e&&e.code))}
function mergeRemote(){ // 부모가 넣은 말 받기 (한 번 받은 지시는 seen에 기록)
  const R=REMOTE;if(!R)return;let ch=0;D.seen=D.seen||{};
  (R.items||[]).forEach(x=>{if(!D.custom.some(y=>y.id===x.id)&&!BANK.some(y=>y.id===x.id)){D.custom.push(x);const r=rec(x.id);r.st='act';addToToday(x.id);ch=1}});
  const key=(t,id,i)=>t+':'+id+':'+i;
  (R.on||[]).forEach((id,i)=>{const k=key('on',id,i);if(D.seen[k])return;D.seen[k]=1;const r=D.items[id];if(r&&r.st!=='act'){r.st='act';r.k=0;addToToday(id)}ch=1});
  (R.off||[]).forEach((id,i)=>{const k=key('off',id,i);if(D.seen[k])return;D.seen[k]=1;const r=D.items[id];if(r){r.st='off'}ch=1});
  (R.extra||[]).forEach(x=>{const w=W(x.id);if(w&&w.cu)(x.w||[]).forEach(v=>{if(v&&!w.w.includes(v))w.w.push(v)})});
  if(ch)save()
}
const totalN=x=>Object.values((x&&x.log)||{}).reduce((a,r)=>a+(r.n||0),0);
async function pull(){
  try{const s=await FB.FS.getDoc(FB.FS.doc(FB.db,'progress','spell_'+ME));if(s.exists()&&s.data().raw){const R=JSON.parse(s.data().raw);if(totalN(R)>totalN(D)){D=R;D.custom=D.custom||[];words().forEach(w=>rec(w.id));try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}}}}catch(e){console.warn('spell load',e&&e.code)}
  KID=ME;REMOTE=await readW();synced=true;push();if(!S)home();
}
async function loadKid(){PV={items:{},custom:[],log:{}};try{const s=await FB.FS.getDoc(FB.FS.doc(FB.db,'progress','spell_'+KID));if(s.exists()&&s.data().raw)PV=JSON.parse(s.data().raw)}catch(e){}
  PV.items=PV.items||{};PV.custom=PV.custom||[];PV.log=PV.log||{};
  const w=await readW();(w.items||[]).forEach(x=>{if(!PV.custom.some(y=>y.id===x.id)){PV.custom.push(x);PV.items[x.id]=PV.items[x.id]||{st:'act',k:0,miss:0,wr:[]}}});
  BANK.forEach(b=>{if(!PV.items[b.id])PV.items[b.id]={st:b.start?'act':'new',k:0,miss:0,wr:[]}});
}
function syncLine(){if(!FB)return '';if(!ME)return `<div class="sync">부모님이 기록을 보려면 <button class="back" id="login">가족 계정으로 로그인</button></div>`;
  if(ROLE==='admin')return `<div class="sync">부모 계정(${esc(ME)}) — 문제를 풀어도 기록이 안 가요. '부모'를 누르면 ${esc(KNAME||'아이')} 기록을 봐요.</div>`;
  if(!ROLE)return `<div class="sync">${esc(ME)} 계정은 가족 목록에 없어요.</div>`;return `<div class="sync">☁️ 기록이 가족 앱으로 저장돼요 (${esc(ME)})</div>`}
async function login(){try{await FB.AU.signInWithPopup(FB.auth,new FB.AU.GoogleAuthProvider())}catch(e){console.warn(e)}}
(async()=>{const cfg=window.firebaseConfig;if(!window.__MOCK_FB&&(!cfg||!cfg.apiKey))return;try{let A,AU,FS;
  if(window.__MOCK_FB)({A,AU,FS}=window.__MOCK_FB);else{const V='https://www.gstatic.com/firebasejs/10.12.2/';A=await import(V+'firebase-app.js');AU=await import(V+'firebase-auth.js');FS=await import(V+'firebase-firestore.js')}
  const app=A.initializeApp(cfg);FB={AU,FS,auth:AU.getAuth(app),db:FS.getFirestore(app)};
  AU.onAuthStateChanged(FB.auth,async u=>{ME=u?(u.email||'').toLowerCase():'';ROLE='';synced=false;PV=null;
    if(ME){try{const m=await FS.getDoc(FS.doc(FB.db,'members',ME));ROLE=m.exists()?(m.data().role||'kid'):''}catch(e){ROLE=''}}
    if(ROLE==='admin'){try{const q=await FS.getDocs(FS.collection(FB.db,'members'));KIDS=[];q.forEach(d=>{const m=d.data();if(m.role==='kid')KIDS.push({e:d.id,n:m.fixName||m.name||d.id})});
      KIDS.sort((a,b)=>(/지호/.test(b.n)?1:0)-(/지호/.test(a.n)?1:0));if(KIDS[0]){KID=KIDS[0].e;KNAME=KIDS[0].n;await loadKid()}}catch(e){console.warn('kids',e&&e.code)}if(!S)home()}
    else if(canSync())await pull();else if(!S)home()})}catch(e){console.warn('firebase',e)}})();
window.SPAPP={D:()=>D,S:()=>S,home,rec,W,buildToday,PV:()=>PV};
home();
})();
