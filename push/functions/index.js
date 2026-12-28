const {initializeApp}=require('firebase-admin/app');
const {getMessaging}=require('firebase-admin/messaging');
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onDocumentWritten}=require('firebase-functions/v2/firestore');
initializeApp();
const topic='eict-public';
exports.eictJoinPublic=onCall({maxInstances:3},async request=>{
 if(!request.auth)throw new HttpsError('unauthenticated','Sign in first');
 const token=request.data?.token;
 if(typeof token!=='string'||token.length<40||token.length>4096)throw new HttpsError('invalid-argument','Invalid token');
 const result=await getMessaging().subscribeToTopic([token],topic);
 if(result.failureCount)throw new HttpsError('unavailable','Please retry');
 return {ok:true};
});
function notice(snapshot){
 const raw=snapshot?.data()?.json;
 if(!raw)return null;
 const a=JSON.parse(raw).announce;
 return a?.on?JSON.stringify([a.kicker,a.l1,a.l2,a.dateLabel,a.body]):null;
}
exports.eictPublicAnnouncement=onDocumentWritten({document:'site/config',maxInstances:2},async event=>{
 const next=notice(event.data.after);
 if(!next||next===notice(event.data.before))return;
 await getMessaging().send({topic,data:{kind:topic},webpush:{headers:{TTL:'86400'}}});
});
