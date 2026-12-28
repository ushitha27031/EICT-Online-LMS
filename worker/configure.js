// First deployment only. No private key is written to the repository.
import {createECDH} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
const prompt=createInterface({input:process.stdin,output:process.stdout});
const uid=(await prompt.question('Verified teacher Firebase UID: ')).trim();
prompt.close();
if(!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))throw Error('Check UID');
const pair=createECDH('prime256v1');
const keys={TEACHER_UID:uid,PUBLIC_KEY:pair.generateKeys('base64url'),PRIVATE_KEY:pair.getPrivateKey('base64url')};
const result=spawnSync('npx',['wrangler','secret','bulk'],{input:JSON.stringify(keys),stdio:['pipe','inherit','inherit'],shell:process.platform==='win32'});
process.exitCode=result.status??1;
