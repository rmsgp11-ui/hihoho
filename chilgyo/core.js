/* 칠교 핵심 계산: 사진 → 모양(마스크), 기울기·크기 맞춤, 풀이 찾기, 맞았는지 확인.
   화면(index.html), 워커, 시험(node)에서 같이 쓴다. 서버·AI를 부르지 않는다.
   길이 단위 1 = 작은 세모의 짧은 변. 조각 7개 넓이의 합 = 8. */
(function(root){
const TAU=Math.PI*2,R2=Math.SQRT2,U0=26;
const center=p=>{let a=0,x=0,y=0;for(let i=0;i<p.length;i++){const[q,r]=p[i],[s,t]=p[(i+1)%p.length],c=q*t-s*r;a+=c;x+=(q+s)*c;y+=(r+t)*c}x/=3*a;y/=3*a;return p.map(([u,v])=>[u-x,v-y])};
const SHAPE={T:center([[0,0],[2,0],[0,2]]),M:center([[0,0],[R2,0],[0,R2]]),S:center([[0,0],[1,0],[0,1]]),Q:center([[0,0],[1,0],[1,1],[0,1]]),P:center([[0,0],[1,0],[2,1],[1,1]])};
const AREA={T:2,M:1,S:.5,Q:1,P:1};
const PIECES=[{id:'T1',s:'T'},{id:'T2',s:'T'},{id:'M',s:'M'},{id:'Q',s:'Q'},{id:'P',s:'P'},{id:'S1',s:'S'},{id:'S2',s:'S'}];
const kind=id=>PIECES.find(p=>p.id===id).s;
const areaOf=ids=>ids.reduce((a,i)=>a+AREA[kind(i)],0);
/* 놓인 조각 {id,x,y,a(도),f(뒤집음)} → 꼭짓점(px) */
function poly(pl,U){const c=Math.cos(pl.a*Math.PI/180),s=Math.sin(pl.a*Math.PI/180);return SHAPE[kind(pl.id)].map(([x,y])=>{if(pl.f)x=-x;return[pl.x+(x*c-y*s)*U,pl.y+(x*s+y*c)*U]})}
/* 다각형 안의 픽셀(중심 기준) */
function eachPixel(p,fn){let a=1e9,b=-1e9;for(const q of p){a=Math.min(a,q[1]);b=Math.max(b,q[1])}
  for(let y=Math.ceil(a-.5);y<=Math.floor(b-.5);y++){const yy=y+.5,xs=[];for(let i=0;i<p.length;i++){const[x1,y1]=p[i],[x2,y2]=p[(i+1)%p.length];if((y1<=yy)!==(y2<=yy))xs.push(x1+(yy-y1)/(y2-y1)*(x2-x1))}
    xs.sort((m,n)=>m-n);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.ceil(xs[i]-.5);x<=xs[i+1]-.5;x++)fn(x,y)}}
/* 거리(칸): on(m[i])인 가장 가까운 픽셀까지 */
function dist(m,w,h,val){const d=new Float32Array(w*h),B=1e6;for(let i=0;i<d.length;i++)d[i]=(!!m[i])===val?0:B;
  const e=1,g=R2;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=d[i];if(!v)continue;if(x)v=Math.min(v,d[i-1]+e);if(y){v=Math.min(v,d[i-w]+e);if(x)v=Math.min(v,d[i-w-1]+g);if(x<w-1)v=Math.min(v,d[i-w+1]+g)}d[i]=v}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(!v)continue;if(x<w-1)v=Math.min(v,d[i+1]+e);if(y<h-1){v=Math.min(v,d[i+w]+e);if(x<w-1)v=Math.min(v,d[i+w+1]+g);if(x)v=Math.min(v,d[i+w-1]+g)}d[i]=v}return d}
const dilate=(m,w,h,r)=>{const d=dist(m,w,h,true),o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=d[i]<=r?1:0;return o};
const erode=(m,w,h,r)=>{const d=dist(m,w,h,false),o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=d[i]>r?1:0;return o};
/* 이어진 덩어리 번호 */
function label(m,w,h,want,eight,lab,start,info){const st=new Int32Array(w*h);let n=start;
  for(let s=0;s<w*h;s++){if((!!m[s])!==want||lab[s])continue;let t=0,ar=0,bd=0;st[t++]=s;lab[s]=n;
    while(t){const i=st[--t],x=i%w,y=(i-x)/w;ar++;if(!x||!y||x===w-1||y===h-1)bd++;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy||(!eight&&dx&&dy))continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if((!!m[j])===want&&!lab[j]){lab[j]=n;st[t++]=j}}}
    info[n]={area:ar,border:bd,ink:want};n++}return n}

/* ---------- 1. 사진에서 모양 찾기 ---------- */
function solveLin(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];if(Math.abs(A[i][i])<1e-9)continue;for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
  const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let v=b[i];for(let c=i+1;c<n;c++)v-=A[i][c]*x[c];x[i]=Math.abs(A[i][i])<1e-9?0:v/A[i][i]}return x}
function analyze(px,w,h){
  const N=w*h,ring=Math.max(3,Math.round(Math.min(w,h)*.04)),B=[];
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(x<ring||y<ring||x>=w-ring||y>=h-ring)B.push([x,y]);
  const bas=(x,y)=>{const u=x/w*2-1,v=y/h*2-1;return[1,u,v,u*v,u*u,v*v]};
  /* 종이 색(그림자·조명 기울기 포함)을 테두리에서 추정 */
  let keep=B,co=null,sig=3;
  const med=[0,1,2].map(c=>{const v=B.map(([x,y])=>px[(y*w+x)*4+c]).sort((a,b)=>a-b);return v[v.length>>1]});
  keep=B.filter(([x,y])=>{let d=0;for(let c=0;c<3;c++)d=Math.max(d,Math.abs(px[(y*w+x)*4+c]-med[c]));return d<60});if(keep.length<30)keep=B;
  for(let it=0;it<4;it++){co=[0,1,2].map(c=>{const A=Array.from({length:6},()=>Array(6).fill(0)),b=Array(6).fill(0);for(const[x,y]of keep){const f=bas(x,y),v=px[(y*w+x)*4+c];for(let i=0;i<6;i++){b[i]+=f[i]*v;for(let j=0;j<6;j++)A[i][j]+=f[i]*f[j]}}for(let i=0;i<6;i++)A[i][i]+=1e-3*keep.length;return solveLin(A,b)});
    const res=([x,y])=>{const f=bas(x,y);let s=0;for(let c=0;c<3;c++){let v=0;for(let i=0;i<6;i++)v+=co[c][i]*f[i];s+=(px[(y*w+x)*4+c]-v)**2}return Math.sqrt(s)};
    const rs=keep.map(res),so=rs.slice().sort((a,b)=>a-b);sig=Math.max(2,so[so.length>>1]);const k2=B.filter(p=>res(p)<sig*3.5+4);if(k2.length>30)keep=k2}
  const raw=new Float32Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=bas(x,y);let s=0;for(let c=0;c<3;c++){let v=0;for(let i=0;i<6;i++)v+=co[c][i]*f[i];s+=(px[(y*w+x)*4+c]-v)**2}raw[y*w+x]=Math.sqrt(s)}
  const df=new Float32Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)continue;const k=a||b?1:3;s+=raw[Y*w+X]*k;n+=k}df[y*w+x]=s/n}
  const so=Float32Array.from(df).sort(),top=so[Math.floor(N*.985)],T=Math.max(17,sig*3.2,top*.2);
  const ink=new Uint8Array(N);let any=0;for(let i=0;i<N;i++)if(df[i]>T){ink[i]=1;any++}
  if(any<N*.003)return{w,h,ok:false};
  /* 끊긴 선을 잇기 위해 조금 불린 선으로 바깥을 구분 */
  const thick=dilate(ink,w,h,1),lab=new Int32Array(N),info=[null];
  let n=label(thick,w,h,false,false,lab,1,info);n=label(thick,w,h,true,true,lab,n,info);
  const bg=info.map(q=>!!q&&!q.ink&&q.border>0);
  const fg=new Uint8Array(N);for(let i=0;i<N;i++)fg[i]=bg[lab[i]]?0:1;
  const fl=new Int32Array(N),fi=[null];label(fg,w,h,true,true,fl,1,fi);
  /* 테두리에 닿은 덩어리(책의 다른 그림·글자)는 다른 후보가 있으면 뺀다 */
  let cand=fi.map((q,i)=>q&&{i,a:q.area,b:q.border}).filter(Boolean);const inner=cand.filter(q=>!q.b&&q.a>N*.01);if(inner.length)cand=inner;
  const mx=Math.max(...cand.map(q=>q.a)),kept=new Set(cand.filter(q=>q.a>=mx*.12).map(q=>q.i));
  let inA=0,allA=0;for(let i=0;i<N;i++)if(kept.has(fl[i])){allA++;if(ink[i])inA++}
  const solid=inA/allA>.5,on=info.map(()=>false);
  for(let i=0;i<N;i++)if(kept.has(fl[i]))on[lab[i]]=true;
  if(solid)info.forEach((q,i)=>{if(q&&!q.ink&&on[i]&&q.area>allA*.02)on[i]=false});
  /* 선으로 그린 그림이면 선 굵기 */
  let stroke=0;if(!solid){let A=0,P=0;for(let i=0;i<N;i++)if(ink[i]&&kept.has(fl[i])){A++;const x=i%w;if((x&&!ink[i-1])||(x<w-1&&!ink[i+1])||(i>=w&&!ink[i-w])||(i<N-w&&!ink[i+w]))P++}stroke=Math.max(1,2*A/Math.max(1,P)-.5);stroke=Math.min(stroke,Math.min(w,h)*.04)}
  return{w,h,ok:true,lab,info,on,bg,solid,stroke,grow:1}}
function toggle(an,x,y){const i=(y|0)*an.w+(x|0),l=an.lab[i];if(!l)return false;if(an.bg[l])return false;an.on[l]=!an.on[l];return true}
function maskOf(an){const{w,h,lab,on}=an,m=new Uint8Array(w*h);let c=0;for(let i=0;i<m.length;i++)if(on[lab[i]]){m[i]=1;c++}if(!c)return m;
  const r=Math.max(2.2,Math.min(w,h)*.007);let k=erode(dilate(m,w,h,r),w,h,r-.01);k=erode(k,w,h,an.grow+(an.stroke?an.stroke/2:0)-.5);
  const lim=r+an.stroke/2,op=dilate(erode(k,w,h,lim),w,h,lim+4);for(let i=0;i<k.length;i++)if(!op[i])k[i]=0;
  let tot=0;const l2=new Int32Array(w*h),q=[null];label(k,w,h,true,true,l2,1,q);const mx=Math.max(0,...q.filter(Boolean).map(z=>z.area));for(let i=0;i<k.length;i++)if(k[i]){if(q[l2[i]].area<mx*.04)k[i]=0;else tot++}
  return tot?k:m}
function maskOfPoly(p,w,h){const m=new Uint8Array(w*h);eachPixel(p,(x,y)=>{if(x>=0&&y>=0&&x<w&&y<h)m[y*w+x]=1});return m}

/* ---------- 2. 윤곽·기울기 ---------- */
function contours(m,w,h){const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&m[y*w+x]?1:0,next=new Map(),K=(x,y)=>y*(w+1)+x,add=(a,b)=>{const v=next.get(a);v?v.push(b):next.set(a,[b])};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(at(x,y)){if(!at(x,y-1))add(K(x,y),K(x+1,y));if(!at(x+1,y))add(K(x+1,y),K(x+1,y+1));if(!at(x,y+1))add(K(x+1,y+1),K(x,y+1));if(!at(x-1,y))add(K(x,y+1),K(x,y))}
  const out=[];for(const[s]of next){while(next.get(s)&&next.get(s).length){const c=[];let k=s,pd=null;do{const v=next.get(k);if(!v||!v.length)break;let j=0;if(v.length>1&&pd!==null){/* 한 점에서 만나면 오른쪽으로 돌아 덩어리를 나눔 */const R={1:w+1,[w+1]:-1,[-1]:-(w+1),[-(w+1)]:1};const z=v.findIndex(q=>q-k===R[pd]);if(z>=0)j=z}const q=v.splice(j,1)[0];c.push([k%(w+1),Math.floor(k/(w+1))]);pd=q-k;k=q}while(k!==s);if(c.length>8)out.push(c)}}return out}
function simplify(c,eps){const n=c.length;let a=0,b=0,md=-1;for(let i=0;i<n;i++){const d=(c[i][0]-c[0][0])**2+(c[i][1]-c[0][1])**2;if(d>md){md=d;b=i}}md=-1;for(let i=0;i<n;i++){const d=(c[i][0]-c[b][0])**2+(c[i][1]-c[b][1])**2;if(d>md){md=d;a=i}}
  const g=c.slice(a).concat(c.slice(0,a));b=(b-a+n)%n;g.push(g[0]);const kp=new Set([0,b,n]),st=[[0,b],[b,n]];while(st.length){const[i,j]=st.pop();if(j-i<2)continue;const[x1,y1]=g[i],[x2,y2]=g[j],L=Math.hypot(x2-x1,y2-y1)||1;let m=0,k=-1;for(let q=i+1;q<j;q++){const d=Math.abs((g[q][0]-x1)*(y2-y1)-(g[q][1]-y1)*(x2-x1))/L;if(d>m){m=d;k=q}}if(m>eps){kp.add(k);st.push([i,k],[k,j])}}
  return[...kp].sort((x,y)=>x-y).slice(0,-1).map(i=>g[i])}
const mod45=a=>{a=((a%45)+45)%45;return a>22.5?a-45:a};
function tilts(polys,U){const E=[];for(const p of polys)for(let i=0;i<p.length;i++){const[x,y]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-y);if(L>U*.55)E.push([mod45(Math.atan2(v-y,u-x)*180/Math.PI),L])}
  const out=[];let rest=E;const tot=E.reduce((a,e)=>a+e[1],0);while(rest.length&&out.length<3){let b=0,bs=-1;for(let t=-22.5;t<22.5;t+=.5){let s=0;for(const[a,L]of rest)s+=L*Math.exp(-((mod45(a-t)/2.2)**2));if(s>bs){bs=s;b=t}}
    let s=0,k=0;for(const[a,L]of rest){const d=mod45(a-b);if(Math.abs(d)<4){s+=L*d;k+=L}}if(!k||k<tot*.09)break;out.push({a:b+s/k,w:k});rest=rest.filter(([a])=>Math.abs(mod45(a-b))>=5)}return out}
/* 마스크 → 풀이판: 조각 크기가 U0px가 되게 맞추고 카메라 기울기(12도 이하)를 바로 세움 */
function normalize(m,w,h,ids){let ar=0,cx=0,cy=0;for(let i=0;i<m.length;i++)if(m[i]){ar++;cx+=i%w+.5;cy+=Math.floor(i/w)+.5}if(ar<200)return null;cx/=ar;cy/=ar;
  const Us=Math.sqrt(ar/areaOf(ids)),ts=tilts(contours(m,w,h).map(c=>simplify(c,Math.max(1.3,Us*.09))),Us),rot=ts.length&&Math.abs(ts[0].a)<=12?ts[0].a:0;
  const k=U0/Us,c=Math.cos(-rot*Math.PI/180),s=Math.sin(-rot*Math.PI/180);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<m.length;i++)if(m[i]){const x=i%w+.5-cx,y=Math.floor(i/w)+.5-cy,X=(x*c-y*s)*k,Y=(x*s+y*c)*k;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
  const pad=Math.round(U0*.6),W=Math.ceil(x1-x0)+2*pad,H=Math.ceil(y1-y0)+2*pad,ox=pad-x0,oy=pad-y0,o=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=(x+.5-ox)/k,Y=(y+.5-oy)/k,a=X*c+Y*s+cx-.5,b=-X*s+Y*c+cy-.5,xi=Math.floor(a),yi=Math.floor(b),fx=a-xi,fy=b-yi,g=(u,v)=>u>=0&&v>=0&&u<w&&v<h&&m[v*w+u]?1:0;
    o[y*W+x]=g(xi,yi)*(1-fx)*(1-fy)+g(xi+1,yi)*fx*(1-fy)+g(xi,yi+1)*(1-fx)*fy+g(xi+1,yi+1)*fx*fy>=.5?1:0}
  const off=[0];for(const t of ts){const d=mod45(t.a-rot);if(Math.abs(d)>5&&off.every(q=>Math.abs(mod45(q-d))>4))off.push(d)}
  return{w:W,h:H,U:U0,mask:o,off,ids:ids.slice(),
    /* 사진 좌표 → 풀이판 좌표 (canvas transform a,b,c,d,e,f) */
    tf:[c*k,s*k,-s*k,c*k,ox-(cx*c-cy*s)*k,oy-(cx*s+cy*c)*k]}}
const outline=b=>contours(b.mask,b.w,b.h).map(c=>simplify(c,1.7)).filter(c=>c.length>2);

/* ---------- 3. 풀이 찾기 ---------- */
function solve(b,opt){opt=opt||{};const{w,h,U,mask}=b,N=w*h,t0=Date.now(),lim=opt.ms||9000,tol=opt.tol||2.6;
  const mOut=dilate(mask,w,h,tol),used=new Uint8Array(N),core=new Uint8Array(N);
  const dx=Math.cos(1.13),dy=Math.sin(1.13),ord=new Int32Array(N),pr=new Float32Array(N);for(let i=0;i<N;i++){ord[i]=i;pr[i]=(i%w)*dx+Math.floor(i/w)*dy}ord.sort((p,q)=>pr[p]-pr[q]);
  const make=pl=>{const p=poly({...pl,x:0,y:0},U),L=[];eachPixel(p,(x,y)=>L.push([x,y]));let a=1e9,c=1e9;for(const[x,y]of L){a=Math.min(a,x);c=Math.min(c,y)}const W=Math.max(...L.map(q=>q[0]))-a+9,H=Math.max(...L.map(q=>q[1]))-c+9,m=new Uint8Array(W*H);for(const[x,y]of L)m[(y-c+4)*W+x-a+4]=1;
    const out=dist(m,W,H,true),inn=dist(m,W,H,false),A=[],C=[],Rg=[];for(let i=0;i<m.length;i++){const x=i%W+a-4,y=Math.floor(i/W)+c-4;if(m[i]){A.push(x,y);if(inn[i]>tol)C.push(x,y)}else if(out[i]<=2)Rg.push(x,y)}
    let v=null,bv=1e9;for(const q of p){const z=q[0]*dx+q[1]*dy;if(z<bv){bv=z;v=q}}return{...pl,A,C,Rg,v}};
  const VAR={},O=opt.off||b.off;for(const s of 'TMQPS'){const st=s==='Q'?2:s==='P'?4:8,id=PIECES.find(p=>p.s===s).id;VAR[s]=[];for(const o of O)for(let k=0;k<st;k++)for(const f of s==='P'?[0,1]:[0])VAR[s].push(make({id,a:k*45+o,f}))}
  const bad=(v,X,Y,L,test)=>{let n=0;for(let i=0;i<L.length;i+=2){const x=L[i]+X,y=L[i+1]+Y;if(x<0||y<0||x>=w||y>=h){n+=2;continue}if(test(y*w+x))n++}return n};
  const tOut=i=>!mOut[i]||core[i],tSoft=i=>!mask[i]||used[i];
  let nodes=0,dead=false,best=null,tBest=0;const res=[];
  const put=(L,arr,X,Y,d)=>{for(let i=0;i<L.length;i+=2){const x=L[i]+X,y=L[i+1]+Y;if(x>=0&&y>=0&&x<w&&y<h)arr[y*w+x]+=d}};
  /* 남은 빈 곳(가는 틈은 무시)에서 한쪽 끝 꼭짓점 */
  function corner(){const f=new Uint8Array(N);for(let i=0;i<N;i++)f[i]=mask[i]&&!used[i]?1:0;const op=dilate(erode(f,w,h,2.1),w,h,2.1);let ar=0,p=-1;for(let k=0;k<N;k++){const i=ord[k];if(op[i]&&f[i]){ar++;if(p<0)p=i}else op[i]=0}
    /* 가장 작은 조각도 못 들어갈 만큼 작은 섬이 남으면 막다른 길 */
    const q=[null];label(op,w,h,true,false,new Int32Array(N),1,q);return{p,ar,dead:q.some(z=>z&&z.area<U*U*.3&&z.area>U*U*.07)}}
  function rec(left){if(++nodes%16===0&&(Date.now()-t0>lim||tBest&&Date.now()-tBest>(opt.more==null?2500:opt.more))){dead=true;return false}
    const c=corner();if(!left.length){if(c.ar>U*U*.3)return false;const s=refine(b,res);const d=defect(b,s);if(opt.log)opt.log(d);if(d>.2||defect.raw>(opt.gate||.04))return false;if(!best||defect.raw<best.d){best={s,d:defect.raw};if(!tBest)tBest=Date.now()}
      /* 1과 √2가 섞여 아슬아슬하게 맞는 가짜 풀이가 있어, 아주 딱 맞지 않으면 조금 더 찾아 가장 좋은 것을 고른다 */
      return best.d<.0085}if(c.p<0||c.dead)return false;
    const cx=c.p%w+.5,cy=Math.floor(c.p/w)+.5,seen={},cd=[];
    for(const id of left){const s=kind(id);if(seen[s])continue;seen[s]=1;for(const v of VAR[s]){const X0=Math.round(cx-v.v[0]),Y0=Math.round(cy-v.v[1]),cap=v.C.length*.5*.16+3;if(bad(v,X0,Y0,v.C,tOut)>cap*1.6)continue;
        let bc=1e9,bx=0,by=0;const at=(x,y)=>{const k=3*bad(v,X0+x,Y0+y,v.A,tSoft)-bad(v,X0+x,Y0+y,v.Rg,tSoft)+.25*(Math.abs(x)+Math.abs(y));if(k<bc){bc=k;bx=x;by=y}};
        for(let y=-4;y<=4;y+=2)for(let x=-4;x<=4;x+=2)at(x,y);{const u=bx,v=by;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if(x||y)at(u+x,v+y)}
        const X=X0+bx,Y=Y0+by;if(bad(v,X,Y,v.A,tOut)>v.A.length*.5*.035+1)continue;const sf=bad(v,X,Y,v.A,tSoft)/(v.A.length/2);if(sf>(tol<3?.2:.3))continue;
        cd.push({id,v,X,Y,k:sf*2-bad(v,X,Y,v.Rg,tSoft)/(v.Rg.length/2)-AREA[s]*(opt.big||.12)})}}
    cd.sort((p,q)=>p.k-q.k);
    for(const q of cd){put(q.v.A,used,q.X,q.Y,1);put(q.v.C,core,q.X,q.Y,1);res.push({id:q.id,x:q.X,y:q.Y,a:((q.v.a%360)+360)%360,f:q.v.f});
      if(rec(left.filter(i=>i!==q.id)))return true;res.pop();put(q.v.A,used,q.X,q.Y,-1);put(q.v.C,core,q.X,q.Y,-1);if(dead)return false}return false}
  const fixed=opt.fixed||[];for(const p of fixed){res.push({...p});const v=make(p),X=Math.round(p.x),Y=Math.round(p.y);put(v.A,used,X,Y,1);put(v.C,core,X,Y,1)}
  rec(b.ids.filter(i=>!fixed.some(p=>p.id===i)).sort((p,q)=>AREA[kind(q)]-AREA[kind(p)]));
  const ok=!!best;return{ok,timeout:dead&&!ok,nodes,ms:Date.now()-t0,sol:ok?best.s:null,d:ok?best.d:null}}

/* 쉬운 조건부터 차례로: 45도만 → 다른 기울기까지 → 비스듬한 사진용으로 너그럽게 */
function solveBest(b,ms){ms=ms||20000;const t0=Date.now(),tries=[[2.4,[0],.024,.55]];if(b.off.length>1)tries.push([2.6,b.off,.03,.5]);tries.push([3.8,b.off,.04,1]);let r=null;
  for(const[tol,off,gate,q]of tries){const left=ms-(Date.now()-t0);if(left<300)break;r=solve(b,{tol,off,gate,ms:left*q});if(r.ok)break}
  if(r.ok)b.slack=calibrate(b,r.sol)?b.slack:.3;else b.slack=.24;r.ms=Date.now()-t0;return r}
/* 조각 개수만 알 때: 그 개수로 만들 수 있는 묶음을 모두 해 보고 가장 딱 맞는 것을 고른다 (같은 모양 조각은 한 번만) */
function combos(n){const out=[],seen=new Set();for(let b=0;b<128;b++){const ids=PIECES.filter((_,i)=>b>>i&1).map(p=>p.id);if(ids.length!==n)continue;const k=ids.map(kind).sort().join('');if(!seen.has(k)){seen.add(k);out.push(ids)}}return out}
function findSet(m,w,h,n,ms){const t0=Date.now(),L=combos(n);let best=null;for(const[tol,gate]of[[2.4,.03],[3.6,.038]]){for(const ids of L){const left=(ms||20000)-(Date.now()-t0);if(left<200)break;const b=normalize(m,w,h,ids);if(!b)return null;const r=solve(b,{tol,gate,off:[0],more:500,ms:Math.min(left,1500)});if(r.ok&&(!best||r.d<best.r.d))best={b,r}}if(best)break}
  if(best)calibrate(best.b,best.r.sol)||(best.b.slack=.3);return best}

/* 어긋난 넓이(빈틈+삐져나옴+겹침). 가는 틈은 무시, 단위 넓이(U*U) 기준 */
function defect(b,pls){const N=b.w*b.h,c=new Uint8Array(N);let out=0;for(const p of pls)eachPixel(poly(p,b.U),(x,y)=>{if(x>=0&&y>=0&&x<b.w&&y<b.h)c[y*b.w+x]++;else out++});const D=new Uint8Array(N);for(let i=0;i<N;i++)D[i]=c[i]>1||(c[i]>0)!==(b.mask[i]>0)?1:0;
  const o=dilate(erode(D,b.w,b.h,1.45),b.w,b.h,1.45);let n=out,raw=out;for(let i=0;i<N;i++){n+=o[i];raw+=D[i]}
  if(!b.per)b.per=outline(b).reduce((a,q)=>a+q.reduce((z,v,i)=>{const u=q[(i+1)%q.length];return z+Math.hypot(u[0]-v[0],u[1]-v[1])},0),0)/b.U;
  /* raw: 둘레 1당 어긋난 폭 */defect.raw=raw/(b.U*b.U)/b.per;return n/(b.U*b.U)}
/* 풀이를 통째로 다듬기: 조각마다 막힌 칸(밖·다른 조각)이 가장 적은 자리로 조금씩 */
function refine(b,pls){const{w,h,U,mask}=b,N=w*h,r=pls.map(p=>({...p})),cn=new Int8Array(N);for(let i=0;i<N;i++)cn[i]=mask[i]?0:1;
  const put=(p,d)=>eachPixel(poly(p,U),(x,y)=>{if(x>=0&&y>=0&&x<w&&y<h)cn[y*w+x]+=d});for(const p of r)put(p,1);
  for(let k=0;k<6;k++){let mv=0;for(const p of r){put(p,-1);let bc=1e9,bx=0,by=0;const s=k<2?1:.5;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){let c=.3*(Math.abs(x)+Math.abs(y));eachPixel(poly({...p,x:p.x+x*s,y:p.y+y*s},U),(X,Y)=>{if(X<0||Y<0||X>=w||Y>=h||cn[Y*w+X])c++});if(c<bc){bc=c;bx=x;by=y}}p.x+=bx*s;p.y+=by*s;if(bx||by)mv++;put(p,1)}if(!mv&&k>1)break}return r}

/* ---------- 4. 놓은 조각 확인·자석 ---------- */
function prep(b){const t=b.U*(b.slack||.17);if(b._t!==t){b._t=t;b._o=dilate(b.mask,b.w,b.h,t)}return b}
/* 비스듬히 찍힌 사진: 찾은 풀이도 통과 못 하면 확인 기준을 그만큼 너그럽게 */
function calibrate(b,sol){for(const t of[.17,.21,.25,.3]){b.slack=t;if(check(b,sol))return true}return false}
const shrink=(p,r)=>{const c=[0,0];for(const q of p){c[0]+=q[0]/p.length;c[1]+=q[1]/p.length}/* 변을 안쪽으로 r만큼 */const n=p.length,L=[];for(let i=0;i<n;i++){const[x,y]=p[i],[u,v]=p[(i+1)%n],l=Math.hypot(u-x,v-y);let nx=(v-y)/l,ny=-(u-x)/l;if((c[0]-x)*nx+(c[1]-y)*ny<0){nx=-nx;ny=-ny}L.push([nx,ny,nx*x+ny*y+r])}
  return p.map((_,i)=>{const A=L[(i+n-1)%n],B=L[i],d=A[0]*B[1]-A[1]*B[0];return[(A[2]*B[1]-A[1]*B[2])/d,(A[0]*B[2]-A[2]*B[0])/d]})};
function pieceOK(b,pl,others){prep(b);let n=0,o=0,v=0;const cov=new Set();for(const q of others)eachPixel(shrink(poly(q,b.U),b._t*.6),(x,y)=>cov.add(y*b.w+x));
  eachPixel(poly(pl,b.U),(x,y)=>{n++;if(x<0||y<0||x>=b.w||y>=b.h||!b._o[y*b.w+x])o++});eachPixel(shrink(poly(pl,b.U),b._t*.6),(x,y)=>{if(cov.has(y*b.w+x))v++});return o<=n*.03+1&&v<=n*.03+1}
function check(b,pls){prep(b);if(pls.length<b.ids.length)return false;for(let i=0;i<pls.length;i++)if(!pieceOK(b,pls[i],pls.filter((_,j)=>j!==i)))return false;
  const m=new Uint8Array(b.w*b.h);for(const p of pls)eachPixel(poly(p,b.U),(x,y)=>{if(x>=0&&y>=0&&x<b.w&&y<b.h)m[y*b.w+x]=1});const d=dilate(m,b.w,b.h,b._t*1.25);let n=0;for(let i=0;i<m.length;i++)if(b.mask[i]&&!d[i])n++;return n<b.U*b.U*.03}
/* 손을 뗐을 때 가까운 자리에 딱 붙이기 */
function snap(b,pl,others,R){const{w,h,U,mask}=b;R=R||U*.42;const block=new Uint8Array(w*h);for(let i=0;i<block.length;i++)block[i]=mask[i]?0:1;for(const q of others)eachPixel(poly(q,U),(x,y)=>{if(x>=0&&y>=0&&x<w&&y<h)block[y*w+x]=1});
  const base=poly({...pl,x:0,y:0},U),ins=[];eachPixel(base,(x,y)=>ins.push([x+.5,y+.5]));const ring=[];const c=shrink(base,-.8);for(let i=0;i<c.length;i++){const[x,y]=c[i],[u,v]=c[(i+1)%c.length],L=Math.hypot(u-x,v-y);for(let t=1.5;t<L-1.5;t+=1.5)ring.push([x+(u-x)*t/L,y+(v-y)*t/L])}
  const hit=(p,X,Y)=>{const x=Math.floor(p[0]+X),y=Math.floor(p[1]+Y);return x<0||y<0||x>=w||y>=h||block[y*w+x]?1:0};
  const cost=(X,Y)=>{let B=0,C=0;for(const p of ins)B+=hit(p,X,Y);for(const p of ring)C+=hit(p,X,Y);return{B:B/ins.length,C:C/ring.length,k:3*B/U-1.5*C/U+.004*Math.hypot(X-pl.x,Y-pl.y)}};
  let best=null;for(let y=-R;y<=R;y+=1.5)for(let x=-R;x<=R;x+=1.5){if(x*x+y*y>R*R)continue;const q=cost(pl.x+x,pl.y+y);if(!best||q.k<best.k)best={...q,x:pl.x+x,y:pl.y+y}}
  for(const s of[.75,.4,.4])for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const X=best.x+x*s,Y=best.y+y*s,q=cost(X,Y);if(q.k<best.k)best={...q,x:X,y:Y}}
  return best.B<.14&&best.C>.22?{...pl,x:best.x,y:best.y}:null}
/* 저장용: 0/1 길이 묶음 */
const pack=m=>{const o=[];let v=0,n=0;for(const x of m){if((x?1:0)===v)n++;else{o.push(n.toString(36));v^=1;n=1}}o.push(n.toString(36));return o.join(',')};
const unpack=(s,N)=>{const m=new Uint8Array(N);let i=0,v=0;for(const t of s.split(',')){const n=parseInt(t,36);if(v)m.fill(1,i,i+n);i+=n;v^=1}return m};
const CG={U0,SHAPE,AREA,PIECES,kind,areaOf,poly,eachPixel,analyze,toggle,maskOf,maskOfPoly,contours,simplify,normalize,outline,solve,defect,refine,solveBest,combos,findSet,check,calibrate,pieceOK,snap,pack,unpack,mod45};
root.CG=CG;if(typeof module!=='undefined')module.exports=CG;
})(typeof self!=='undefined'?self:globalThis);
