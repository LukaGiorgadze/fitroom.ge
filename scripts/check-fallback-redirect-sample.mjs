import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile),dir='backups/collection-fallback-2026-09-09';
const plan=JSON.parse(fs.readFileSync(dir+'/plan.json'));
const sample=[];
for(const kind of ['update','create'])for(const prefix of ['/ka/','/en/'])sample.push(plan.find(p=>p.kind===kind&&p.path.startsWith(prefix)));
const results=[];
outer:for(const p of sample)for(const trailing of ['','/']){
 const {stdout}=await run('curl',['-sS','--max-time','20','-b','/private/tmp/fitroom-fallback.cookies','-D','-','-o','/dev/null','https://qsuqsb-c6.myshopify.com'+p.path+trailing]);
 const status=Number([...stdout.matchAll(/^HTTP\/\S+ (\d+)/gm)].filter(m=>Number(m[1])>=200).at(-1)?.[1]);
 const location=stdout.match(/^location:\s*(.+)$/im)?.[1].trim();
 results.push({kind:p.kind,path:p.path+trailing,target:p.target,status,location,ok:status===301&&location===p.target});
 if(status===429)break outer;
 await new Promise(resolve=>setTimeout(resolve,2200));
}
fs.writeFileSync(dir+'/redirect-http-sample.json',JSON.stringify(results,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({checked:results.length,passed:results.filter(r=>r.ok).length,failures:results.filter(r=>!r.ok)},null,2));
