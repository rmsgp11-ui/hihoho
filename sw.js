// 우리가족 앱 알림 일꾼: 앱이 꺼져 있어도 서버(Worker)가 보낸 웹 푸시를 받아 알림으로 띄움
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let m={};try{m=e.data?e.data.json():{}}catch(er){m={title:'우리가족',body:e.data?e.data.text():''}}
  const title=m.title||'🚨 공부 마감 시간이 한 시간 남았어!';
  e.waitUntil(self.registration.showNotification(title,{body:m.body||'지금 바로 남은 공부를 끝내자!',tag:m.tag||'deadline',renotify:true,requireInteraction:true,vibrate:[600,200,600,200,600,200,600],icon:'icon-192.png',badge:'icon-192.png',data:{url:m.url||self.registration.scope}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||self.registration.scope;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{for(const c of L){if(c.url.startsWith(self.registration.scope)&&'focus' in c){c.postMessage({t:'alarm'});return c.focus()}}return self.clients.openWindow(u+(u.includes('?')?'&':'?')+'from=push')}))});
