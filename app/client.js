import('/app/updates.js').catch(()=>{});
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
async function setup(){
 if(!('serviceWorker' in navigator))return statusText('This browser does not support web apps.');
 await navigator.serviceWorker.register('/eict-sw.js',{updateViaCache:'none'});
 if(!navigator.onLine)return statusText('Reconnect to manage alerts.');
 if(apple&&!standalone)return statusText('Open EICT from your home screen to enable notifications.');
 const push=await import('./push.js');
 if(!push.api)return statusText('Phone alerts are awaiting setup.');
 const [{initializeApp},{getAuth,sendEmailVerification}]=await Promise.all(['app','auth'].map(n=>import('https://www.gstatic.com/firebasejs/11.0.2/firebase-'+n+'.js')));
 const auth=getAuth(initializeApp(window.FIREBASE_CONFIG));
 await auth.authStateReady();
 push.watchAccount(auth);
 if(document.body.dataset.role==='teacher'&&auth.currentUser){
  const user=auth.currentUser;
  if(user.email?.toLowerCase()!=='ushithasamudaya@gmail.com')return statusText('Sign in to the dashboard with the EICT teacher account first.');
  await user.reload();
  if(!user.emailVerified){
   statusText('Verify your teacher email first. After verification, reopen this screen.');
   const verify=el('alerts');
   verify.hidden=false;verify.textContent='Send verification email';
   verify.onclick=async()=>{
    verify.disabled=true;
    try{await sendEmailVerification(user);statusText('Check your email, follow the verification link, then reopen EICT Teacher.')}
    catch{verify.disabled=false;statusText('Could not send. Sign in again or retry later.')}
   };
   return;
  }
  await user.getIdToken(true);
 }
 await push.mount(el('messages'),document.body.dataset.role,auth.currentUser);
}
setup().catch(e=>statusText(e.message));
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
