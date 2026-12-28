import {configure} from './runtime.js';
import {createRemoteJWKSet,jwtVerify} from 'jose';
import {buildPushPayload} from '@block65/webcrypto-web-push';
const project='eict-60955',origin='https://eictonline.com';
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const validBatch=/^AL-(27(-SI)?|28)$/;
const statement=(env,sql,...values)=>values.length?env.DB.prepare(sql).bind(...values):env.DB.prepare(sql);
const run=(env,sql,...values)=>statement(env,sql,...values).run();
const check=(condition,status=400)=>{if(!condition)throw status};
export function validEndpoint(sub){
 try{
  const url=new URL(sub.endpoint);
  return url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&
   /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(url.hostname)&&
   /^[\w-]{87}$/.test(sub.keys.p256dh)&&/^[\w-]{22}$/.test(sub.keys.auth);
 }catch{return false}
}
async function identity(token,env){
 let uid;
 try{
  const {payload}=await jwtVerify(token,jwks,{issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],requiredClaims:['sub','exp','iat']});
  uid=payload.sub;
  if(!env.TEACHER_UID&&payload.email_verified===true&&payload.email?.toLowerCase()==='ushithasamudaya@gmail.com'){
   env.TEACHER_UID=uid;
  }
 }catch{throw 401}
 check(uid&&/^[a-zA-Z0-9_-]{1,128}$/.test(uid),401);
 if(uid===env.TEACHER_UID)return {uid,group:'teacher'};
 const r=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/students/'+uid,{headers:{Authorization:'Bearer '+token}});
 check(r.ok,403);
 const f=(await r.json()).fields,batch=f.batch?.stringValue,track=f.track?.stringValue;
 check(validBatch.test(batch)&&f.code?.stringValue,403);
 return {uid,group:batch+'.'+(['live','rec','solo'].includes(track)?track:'other')};
}
export async function queue(env,id,due,targets,payload,ttl=3600000){
 await run(env,'INSERT OR IGNORE INTO jobs VALUES(?,?,?,?,?)',id,due,due+ttl,JSON.stringify(targets),JSON.stringify(payload));
}
export async function handle(env,user,b){
 const {uid,group}=user,now=Date.now();
 if(b.action==='subscribe'){
  check(validEndpoint(b.sub));check(b.role===(group==='teacher'?'teacher':'student'),403);
  await run(env,'INSERT OR REPLACE INTO devices VALUES(?,?,?,?)',b.sub.endpoint,uid,group,JSON.stringify(b.sub));
  return;
 }
 if(b.action==='off')return void await run(env,'DELETE FROM devices WHERE uid=? AND endpoint=?',uid,b.endpoint);
 if(b.action==='test'){
  await queue(env,'test:'+uid+':'+Math.floor(now/15000),now,['u:'+uid],{title:'EICT Online',body:'Notifications are working.',url:group==='teacher'?'/teacher/':'/app/'});
  return;
 }
 if(['register','join','zoom'].includes(b.action)){
  check(group!=='teacher',403);
  const title={register:'New student registered',join:'Student entered the virtual classroom',zoom:'Student opened the Zoom link'}[b.action];
  const key=b.action+':'+uid+(b.action==='register'?'':':'+Math.floor(now/300000));
  if(b.action==='register'){
   const saved=await run(env,'INSERT OR IGNORE INTO settings VALUES(?,?)',key,'1');
   if(!saved.meta.changes)return;
  }
  await queue(env,key,now,['teacher'],{title,body:group.split('.')[0]+' · Open EICT Teacher for details.',url:b.action==='register'?'/Admin.html#students':'/vclass/teacher.html'});
  return;
 }
 check(uid===env.TEACHER_UID&&group==='teacher',403);
 if(b.action==='mark'){
  check(/^[a-zA-Z0-9_-]{1,128}$/.test(b.uid)&&Number.isInteger(b.week)&&b.week>=0);
  return queue(env,crypto.randomUUID(),now,['u:'+b.uid],{title:'EICT · Weekly marks',body:'Week '+(b.week+1)+' was updated. Sign in to see your result.',url:'/Journey.html'});
 }
 if(b.action==='notice'){
  check(Array.isArray(b.to)&&b.to.length&&b.to.length<=500&&b.to.every(t=>/^(u:[\w-]{1,128}|AL-(27(-SI)?|28)\.(all|live|rec|solo|other))$/.test(t)));
  const due=Math.max(now,Number(b.at||0));check(due<=now+31*86400000);
  return queue(env,crypto.randomUUID(),due,b.to,{title:String(b.title).slice(0,90),body:String(b.message).slice(0,230),url:'/app/'},86400000);
 }
 if(b.action==='schedule'){
  check(Array.isArray(b.classes)&&b.classes.length<=80&&Array.isArray(b.before)&&b.before.length<=4);
  for(const c of b.classes)check(validBatch.test(c.batch)&&['all','live','solo','rec','other'].includes(c.to)&&Number.isInteger(c.day)&&c.day>=0&&c.day<7&&/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time));
  check(b.before.every(n=>Number.isInteger(n)&&n>=1&&n<=1440));
  return void await run(env,"INSERT OR REPLACE INTO settings VALUES('classes',?)",JSON.stringify({classes:b.on?b.classes:[],before:b.before}));
 }
 throw 400;
}
export async function reminders(env,now){
 const s=await statement(env,"SELECT value FROM settings WHERE id='classes'").first();
 if(!s)return;
 const {classes,before}=JSON.parse(s.value);
 for(const c of classes)for(const mins of before){
  const sl=new Date(now+(330+mins)*60000);
  const stamp=sl.toISOString();
  if(sl.getUTCDay()!==c.day||stamp.slice(11,16)!==c.time)continue;
  const group=c.batch+'.'+c.to;
  await queue(env,'rem:'+group+stamp.slice(0,16)+':'+mins,now,[group],{title:'EICT · Class in '+mins+' min',body:c.batch+' · '+c.time+' Sri Lanka time',url:'/app/'},mins*60000);
 }
}
export async function drain(env,now=Date.now()){
 const jobs=(await statement(env,'SELECT * FROM jobs WHERE due<=? AND until_at>? ORDER BY due LIMIT 8',now,now).all()).results;
 for(const j of jobs){
  await env.DB.batch([
   statement(env,`INSERT OR IGNORE INTO deliveries(id,endpoint,owner)
     SELECT ?,endpoint,uid FROM devices WHERE grp IN (SELECT value FROM json_each(?))
     OR substr(grp,1,instr(grp,'.')-1)||'.all' IN (SELECT value FROM json_each(?))
     OR 'u:'||uid IN (SELECT value FROM json_each(?))`,j.id,j.audience,j.audience,j.audience),
   statement(env,'UPDATE jobs SET due=until_at WHERE id=?',j.id)
  ]);
 }
 const rows=(await statement(env,`SELECT d.id,d.endpoint,v.grp,v.sub,j.payload,j.until_at FROM deliveries d JOIN jobs j ON j.id=d.id JOIN devices v ON v.endpoint=d.endpoint AND v.uid=d.owner WHERE d.done<=? AND j.until_at>? ORDER BY j.until_at LIMIT 8`,now,now).all()).results;
 await Promise.all(rows.map(async r=>{
  const lock=await run(env,'UPDATE deliveries SET done=? WHERE id=? AND endpoint=? AND done<=?',now+120000,r.id,r.endpoint,now);
  if(!lock.meta.changes)return;
  try{
   const payload=JSON.parse(r.payload);
   if(payload.url==='/app/'){
    payload.url=({'AL-27':'/Class.html','AL-27-SI':'/2027Sinhala.html','AL-28':'/Class2.html'})[r.grp.split('.')[0]]||payload.url;
   }
   const msg={data:JSON.stringify(payload),options:{ttl:Math.max(1,Math.floor((r.until_at-now)/1000))}};
   const opts=await buildPushPayload(msg,JSON.parse(r.sub),{subject:origin,publicKey:env.PUBLIC_KEY,privateKey:env.PRIVATE_KEY});
   const result=await fetch(r.endpoint,{...opts,redirect:'error'});
   if([404,410].includes(result.status))await run(env,'DELETE FROM devices WHERE endpoint=?',r.endpoint);
   if(result.ok||[400,404,410].includes(result.status))await run(env,'DELETE FROM deliveries WHERE id=? AND endpoint=?',r.id,r.endpoint);
  }catch{console.warn('Push failed; retry pending')}
 }));
}
export default {
 async fetch(request,env,ctx){
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization,Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store'};
  if(request.method==='OPTIONS')return new Response(null,{headers});
  env=await configure(env);
  if(request.method==='GET')return Response.json({key:env.PUBLIC_KEY},{headers});
  try{
   check(request.method==='POST'&&request.headers.get('Origin')===origin,403);
   const user=await identity((request.headers.get('Authorization')||'').replace(/^Bearer /,''),env);
   const raw=await request.text();check(raw.length<40000);
   await handle(env,user,JSON.parse(raw));
   ctx.waitUntil(drain(env));
   return Response.json({ok:true},{headers});
  }catch(e){return Response.json({ok:false},{headers,status:typeof e==='number'?e:500})}
 },
 async scheduled(event,env){
  env=await configure(env);
  const now=event.scheduledTime;
  await reminders(env,now);await drain(env,now);
  if(new Date(now).getUTCMinutes()===0){
   await run(env,'DELETE FROM jobs WHERE until_at<=?',now);
   await run(env,'DELETE FROM deliveries WHERE id NOT IN (SELECT id FROM jobs)');
  }
 }
};
