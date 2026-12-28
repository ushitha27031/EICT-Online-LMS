const el=id=>document.getElementById(id);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
el('setup').hidden=!!standalone;
if(apple)el('instructions').textContent='In Safari, tap Share → Add to Home Screen. Open EICT from your home screen for notifications.';
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();
 el('install').hidden=false;
 el('install').onclick=async()=>{
  el('install').hidden=true;
  await event.prompt();
 };
});
window.addEventListener('appinstalled',()=>el('setup').hidden=true);
function connectivity(){ el('offline').hidden=navigator.onLine; }
connectivity();
addEventListener('online',connectivity);
addEventListener('offline',connectivity);
const statusText=s=>el('status').textContent=s;
const vapidKey=''; // Firebase Console > Cloud Messaging > Web Push certificates (public key only)
async function setup(){
 if(!('serviceWorker' in navigator))return statusText('Open this site in a browser that supports web apps.');
 await navigator.serviceWorker.register('/eict-sw.js');
 if(!navigator.onLine)return statusText('Reconnect and reopen EICT to manage alerts.');
 if(apple&&!standalone)return statusText('Install EICT first, then open it from your home screen.');
 if(!vapidKey)return statusText('Phone alerts are not available yet. Check the website for updates.');
 if(!window.FIREBASE_CONFIG||!('Notification' in window)||!('PushManager' in window))return statusText('Alerts are unavailable in this browser.');
 const base='https://www.gstatic.com/firebasejs/11.0.2/firebase-';
 const [{initializeApp},{getMessaging,getToken,deleteToken,isSupported},{getAuth},{getFunctions,httpsCallable}]=await Promise.all(['app','messaging','auth','functions'].map(name=>import(base+name+'.js')));
 if(!await isSupported())return statusText('Alerts are unavailable in this browser.');
 const app=initializeApp(window.FIREBASE_CONFIG),auth=getAuth(app),messaging=getMessaging(app);
 await auth.authStateReady();
 const reg=await navigator.serviceWorker.ready;
 const key='eict-public-alerts';
 let active=localStorage.getItem(key)==='yes'&&Notification.permission==='granted';
 const btn=el('alerts');
 function render(){
  btn.hidden=false;
  btn.textContent=active?'Turn off notifications':'Turn on notifications';
  statusText(active?'Public alerts are on for this device.':!auth.currentUser?'Sign in to your class first, then return here.':'Only public announcements will appear on this device.');
  btn.disabled=!active&&!auth.currentUser;
 }
 async function subscribe(){
  const token=await getToken(messaging,{vapidKey,serviceWorkerRegistration:reg});
  await httpsCallable(getFunctions(app),'eictJoinPublic')({token});
  localStorage.setItem(key,'yes');
  active=true;
 }
 btn.onclick=async()=>{
  btn.disabled=true;
  try{
   if(active){
    await deleteToken(messaging);
    localStorage.removeItem(key);active=false;
   }else{
    if(await Notification.requestPermission()!=='granted'){
     statusText('Allow notifications in your browser settings to enable alerts.');return;
    }
    await subscribe();
   }
   render();
  }catch{statusText('Could not change alerts. Please retry when connected.')}
  finally{btn.disabled=false}
 };
 if(active&&auth.currentUser)try{await subscribe()}catch{render();statusText('Could not refresh alerts. Reopen EICT to retry.');return}
 render();
}
setup().catch(()=>statusText('Could not load alerts. Reopen EICT when connected.'));
