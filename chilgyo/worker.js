importScripts('core.js?v=1');
onmessage=e=>{const{id,op,a}=e.data;let r=null;try{
  if(op==='solve'){r=CG.solveBest(a.b,a.ms);r={ok:r.ok,sol:r.sol,slack:a.b.slack}}
  else if(op==='find'){const q=CG.findSet(a.m,a.w,a.h,a.n,a.ms);r=q?{ok:true,b:q.b,sol:q.r.sol}:{ok:false}}
  else if(op==='hint'){const q=CG.solve(a.b,{fixed:a.fixed,off:a.off,tol:a.tol,gate:.05,ms:a.ms});r={ok:q.ok,sol:q.sol}}
}catch(x){r={ok:false,err:String(x)}}postMessage({id,r})};
