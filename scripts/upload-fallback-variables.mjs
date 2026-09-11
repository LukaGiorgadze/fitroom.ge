import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir='backups/collection-fallback-2026-09-09';
const stages=JSON.parse(fs.readFileSync(dir+'/staged-upload-private.json'));
for(const [i,name]of ['updates','creates'].entries()){
 const t=stages[i];
 if(t.url!=='https://shopify-staged-uploads.storage.googleapis.com/')throw Error('Unexpected upload destination');
 const args=['-fsS','--max-time','60','-X','POST',t.url];
 for(const p of t.parameters)args.push('--form-string',p.name+'='+p.value);
 args.push('-F','file=@'+dir+'/'+name+'.jsonl;type=text/jsonl');
 const response=execFileSync('curl',args,{encoding:'utf8',timeout:65000});
 fs.writeFileSync(dir+'/'+name+'-upload-response.xml',response,{mode:0o600});
 console.log(name+' upload successful');
}
