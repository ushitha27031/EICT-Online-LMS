// Never serve saved copies of lessons, marks, portal HTML or admin pages.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('eict-shell-'))await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'||/\.(js|css|json|webmanifest)$/.test(u.pathname)){
  e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>{
   if(e.request.mode!=='navigate')return Response.error();
   return new Response('<meta name="viewport" content="width=device-width"><p>You are offline. Reconnect for current EICT content.</p><button onclick="location.reload()">Try again</button>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }));
 }
});
self.addEventListener('push',event=>{
 const {title,body,url}=event.data.json();
 const path=['/Admin.html#students','/vclass/teacher.html','/teacher/','/Journey.html','/app/','/Class.html','/Class2.html','/2027Sinhala.html'].includes(url)?url:'/app/';
 event.waitUntil(self.registration.showNotification(title,{body,data:path,icon:'/app/icon-192.png'}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow(new URL(event.notification.data,location.origin).href));
});
