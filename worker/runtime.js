// Initialize this deployment once. Only the public application key leaves D1.
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
let saved;
export async function configure(env){
 if(env.PRIVATE_KEY&&env.PUBLIC_KEY)return env;
 if(!saved){
  const read=()=>env.DB.prepare("SELECT value FROM settings WHERE id='vapid'").first();
  let row=await read();
  if(!row){
   const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
   const pub=await crypto.subtle.exportKey('raw',keys.publicKey);
   const priv=await crypto.subtle.exportKey('jwk',keys.privateKey);
   const value=JSON.stringify({PUBLIC_KEY:encode(new Uint8Array(pub)),PRIVATE_KEY:priv.d});
   await env.DB.prepare("INSERT OR IGNORE INTO settings VALUES('vapid',?)").bind(value).run();
   row=await read();
  }
  saved=JSON.parse(row.value);
 }
 return {...env,...saved,DB:env.DB};
}
