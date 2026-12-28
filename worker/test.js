import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomBytes,createECDH} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{handle,drain,reminders} from './index.js';
function keys(){
 const e=createECDH('prime256v1');
 return {publicKey:e.generateKeys('base64url'),privateKey:e.getPrivateKey('base64url')};
}
test('EICT notifications by account and Sri Lanka time',async t=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('schema.sql','utf8'));
 const DB={prepare(sql){const s=db.prepare(sql);return {first:()=>s.get(),bind(...args){return {run:()=>({meta:s.run(...args)}),first:()=>s.get(...args),all:()=>({results:s.all(...args)})}}}},batch:async list=>list.map(q=>q.run())};
 const pair=keys();
 const env={DB,TEACHER_UID:'sir',PUBLIC_KEY:pair.publicKey,PRIVATE_KEY:pair.privateKey};
 const devices=[{uid:'sir',group:'teacher'},{uid:'a',group:'AL-27.live'},{uid:'b',group:'AL-27-SI.live'}];
 const [sir,a]=devices;
 let sent=[];
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(opts.body.byteLength,4096);
  sent.push(url.split('/').pop());return new Response('',{status:201});
 });
 for(const d of devices){
  const sub={endpoint:'https://fcm.googleapis.com/fcm/send/'+d.uid,keys:{p256dh:keys().publicKey,auth:randomBytes(16).toString('base64url')}};
  await handle(env,d,{action:'subscribe',role:d===sir?'teacher':'student',sub});
 }
 const check=async(expected,now=Date.now()+100)=>{
  await drain(env,now);assert.deepEqual(sent.sort(),expected);sent=[];
 };
 await assert.rejects(handle(env,a,{action:'notice'}),e=>e===403);
 await assert.rejects(handle(env,a,{action:'subscribe',sub:{endpoint:'http://localhost'}}),e=>e===400);
 assert.equal((await worker.fetch(new Request('https://example.org',{method:'POST',headers:{Origin:'https://eictonline.com'}}),env,{})).status,401);
 for(const action of ['register','join','zoom']){
  await handle(env,a,{action});await handle(env,a,{action});await check(['sir']);
 }
 await handle(env,sir,{action:'mark',uid:'a',week:0});await check(['a']);
 await handle(env,sir,{action:'notice',to:['AL-27-SI.all'],title:'Reminder',message:'Test'});await check(['b']);
 const at=Date.parse('2028-01-05T12:20:00Z');
 await handle(env,sir,{action:'schedule',on:true,before:[10],classes:[{batch:'AL-27',day:3,time:'18:00',to:'live'}]});
 await reminders(env,at-60000);await check([],at-60000);
 await reminders(env,at);await reminders(env,at);await check(['a'],at);
 await check([],at+60000);
});
