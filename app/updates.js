// Keep work in progress intact when Pages publishes a new release.
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone){
 const baseline=new Map();
 const sources=[location.pathname,...Array.from(document.querySelectorAll('script[src],link[rel=stylesheet]'),node=>node.src||node.href).filter(x=>new URL(x).origin===location.origin)];
 let busy=false;
 async function check(){
  if(busy||document.hidden||!navigator.onLine||document.getElementById('eict-refresh'))return;
  busy=true;
  try{
   for(const url of new Set(sources)){
    const r=await fetch(url,{method:'HEAD',cache:'no-store'});
    const tag=r.headers.get('etag')||r.headers.get('last-modified');
    if(!r.ok||!tag)continue;
    if(baseline.has(url)&&baseline.get(url)!==tag){
     const b=document.createElement('button');
     b.id='eict-refresh';b.textContent='Website updated · Tap to reload';
     b.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483647;color:white;background:#192449;border-radius:14px;padding:12px;font:600 14px system-ui;width:max-content;max-width:95vw';
     b.onclick=()=>location.reload();document.body.append(b);break;
    }
    baseline.set(url,tag);
   }
  }catch{}finally{busy=false}
 }
 check();setInterval(check,120000);document.addEventListener('visibilitychange',check);
}
