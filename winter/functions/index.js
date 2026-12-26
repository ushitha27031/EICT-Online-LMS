'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {randomInt,randomUUID}=require('node:crypto');
initializeApp();
const db=getFirestore();
const end=Date.parse('2026-12-29T19:00:00+05:30');
function reject(code){throw new HttpsError(code,code)}
function active(){if(Date.now()>=end)reject('failed-precondition')}
exports.winterGift2026=onCall({
  region:'us-central1',maxInstances:2,timeoutSeconds:15,
  cors:['https://eictonline.com','https://www.eictonline.com']
},async ({data,auth})=>{
  active();
  if(data?.action==='open'){
    if(randomInt(50)!==0)return {coins:0};
    const ticket=randomUUID(),coins=randomInt(1,101);
    const expires=Math.min(end,Date.now()+600000);
    await db.collection('winterTickets2026').doc(ticket).create({coins,expires});
    return {coins,ticket,expires};
  }
  if(data?.action!=='claim'||typeof data.ticket!=='string'||!/^[a-f0-9-]{36}$/.test(data.ticket))reject('invalid-argument');
  if(!auth?.uid||!auth.token.email||auth.token.firebase?.sign_in_provider!=='password')reject('unauthenticated');
  const uid=auth.uid, ticket=db.collection('winterTickets2026').doc(data.ticket);
  const user=db.collection('winterWins2026').doc(uid);
  return db.runTransaction(async tx=>{
    const [gift,student,wins]=await tx.getAll(ticket,db.collection('students').doc(uid),user);
    const p=student.data(),g=gift.data();
    if(!p||!p.code||typeof p.code!=='string'||!/^[-a-zA-Z0-9_]{1,64}$/.test(p.code)||p.blocked||p.disabled||
       ['suspended','blocked','pending'].includes(p.status)||String(p.email||'').trim().toLowerCase()!==auth.token.email.toLowerCase())reject('permission-denied');
    if(!g||g.expires<=Date.now())reject('deadline-exceeded');
    if(g.uid===uid)return {coins:g.coins,wins:g.win};
    if(g.uid)reject('already-exists');
    const codeRef=db.collection('winterCodes2026').doc(p.code);
    const marks=db.collection('marks').doc(p.code);
    const [used,mark,profiles]=await Promise.all([tx.get(codeRef),tx.get(marks),tx.get(db.collection('students').where('code','==',p.code).limit(2))]);
    if(profiles.size!==1||profiles.docs[0].id!==uid||(mark.get('uid')&&mark.get('uid')!==uid))reject('permission-denied');
    const win=1+Math.max(wins.get('count')||0,used.get('count')||0);
    if(win>2)reject('resource-exhausted');
    active();
    tx.set(user,{count:win});
    tx.set(codeRef,{count:win});
    tx.update(ticket,{uid,win});
    tx.set(marks,{bonus:FieldValue.increment(g.coins),updated:FieldValue.serverTimestamp(),
      bonusLog:FieldValue.arrayUnion({n:g.coins,at:new Date().toISOString(),how:'Santa 2026 #'+win})},{merge:true});
    return {coins:g.coins,wins:win};
  });
});
