// Public Worker URL only. The signing key never goes in this repository.
export const api='https://eict-alerts.ushithasamudaya.workers.dev/';
export async function send(user,action,fields={}){
 if(!api||!user)throw Error('Sign in and connect the EICT notification service first.');
 const r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify({action,...fields}),keepalive:true});
 if(!r.ok)throw Error(r.status===403?'Use the correct student or teacher account.':'Could not sync EICT alerts. Try again.');
}
export async function mount(box,role,user){
 const status=box.querySelector('[role=status]'),btn=box.querySelector('[data-enable]'),test=box.querySelector('[data-test]');
 const show=t=>status.textContent=t;
 if(!api)return show('Phone alerts are awaiting setup.');
 if(!user)return show('Sign in to '+(role==='teacher'?'the teacher dashboard':'your class')+' and return here to enable alerts.');
 if(!('PushManager' in window)||!('Notification' in window)||!navigator.serviceWorker)return show('Install EICT on your home screen and open it there to enable notifications.');
 const reg=await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();
 const owner='eict-notification-account';
 const draw=()=>{
  btn.hidden=false;test.hidden=!sub;
  btn.textContent=sub?'Turn off notifications':'Enable notifications';
  show(sub?'Alerts enabled on this device.':'Tap Enable and allow notifications.');
 };
 async function off(){
  if(!sub)return;
  await sub.unsubscribe();
  localStorage.removeItem(owner);sub=null;
 }
 if(sub&&localStorage.getItem(owner)!==user.uid)await off();
 if(sub)await send(user,'subscribe',{role,sub});
 draw();
 btn.onclick=async()=>{
  btn.disabled=true;
  try{
   if(sub){
    const endpoint=sub.endpoint;
    await off();draw();await send(user,'off',{endpoint});
   }else{
    if(await Notification.requestPermission()!=='granted')return show('Allow notifications in your device settings and try again.');
    const {key}=await (await fetch(api)).json();
    sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    try{await send(user,'subscribe',{role,sub});localStorage.setItem(owner,user.uid)}
    catch(e){await off();throw e}
    draw();
   }
  }catch(e){show(e.message)}finally{btn.disabled=false}
 };
 test.onclick=async()=>{
  test.disabled=true;
  try{await send(user,'test');show('Test queued. Check your device.')}catch(e){show(e.message)}
  finally{test.disabled=false}
 };
}
export async function watchAccount(auth){
 auth.onAuthStateChanged(async user=>{
  const owner=localStorage.getItem('eict-notification-account');
  if(!owner||owner===user?.uid||!navigator.serviceWorker)return;
  const reg=await navigator.serviceWorker.getRegistration('/');
  const sub=await reg?.pushManager.getSubscription();
  if(sub)await sub.unsubscribe();
  localStorage.removeItem('eict-notification-account');
 });
}
