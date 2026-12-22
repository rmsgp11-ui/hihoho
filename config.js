// Firebase 웹 앱 설정 (공개되어도 되는 값이에요. 데이터 보호는 Firestore 보안 규칙이 맡아요.)
window.firebaseConfig = {
  apiKey: "AIzaSyDbt4FrmyLyzQCMU98ZKUyp2QhSJfLgDIs",
  authDomain: "study-ho.firebaseapp.com",
  projectId: "study-ho",
  storageBucket: "study-ho.firebasestorage.app",
  messagingSenderId: "535637659184",
  appId: "1:535637659184:web:8f26bf8d8b0d1e187027f5"
};

window.AI_URL="https://hihoho-ai.rmsgp11.workers.dev";

// 부모 12/22: API 비용 절약. AI는 학습 탭 「새 피드백 받기」(window.__aiOk 켤 때)만 쓴다. 나머지 AI 호출(/, /work, /read)은 여기서 막는다.
// 알림(/remind, /push), 가계부·입금 문자 가져오기(/pull, /deposit/*)는 AI 호출이 아니라 그대로 둔다.
window.AI_OFF=true;
(function(){var of=window.fetch&&window.fetch.bind(window);if(!of)return;window.fetch=function(u,o){try{var s=String(u&&u.url||u),b=String(window.AI_URL||'').replace(/\/$/,'');
  if(b&&window.AI_OFF&&!window.__aiOk&&(s===b||s===b+'/'||s.indexOf(b+'/work')===0||s.indexOf(b+'/read')===0))return Promise.reject({code:'ai_off',message:'비용 절약으로 AI 꺼 둠'})}catch(e){}return of(u,o)}})();
