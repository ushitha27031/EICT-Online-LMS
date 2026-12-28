const version='eict-shell-1';
const shell=['/app/','/app/client.js','/app/icon-192.png','/app/icon-512.png','/app.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith('eict-shell-')&&k!==version) await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(shell.includes(u.pathname)){
   e.respondWith(fetch(e.request).catch(()=>caches.match(u.pathname)));
 }else if(e.request.mode==='navigate'){
   e.respondWith(fetch(e.request).catch(()=>Response.redirect(location.origin+'/app/')));
 }
});
self.addEventListener('push',e=>{
 let data;
 try{ data=e.data.json().data; }catch{return}
 if(data?.kind!=='eict-public')return;
 e.waitUntil(self.registration.showNotification('EICT Online',{
  body:'Your teacher posted an announcement. Tap to read it.',
  tag:'eict-public',icon:'/app/icon-192.png'
 }));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.openWindow('/EICT.html'));
});
