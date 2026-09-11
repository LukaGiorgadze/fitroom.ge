import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile),dir='backups/collection-fallback-2026-09-09',base='https://qsuqsb-c6.myshopify.com';
const plan=JSON.parse(fs.readFileSync(dir+'/plan.json'));
const results=[];
for(const path of [...new Set(plan.map(p=>p.target))]){
 const {stdout}=await run('curl',['-sS','--max-time','25','-b','/private/tmp/fitroom-fallback.cookies','-D','-',base+path],{maxBuffer:5*1024*1024});
 const block=[...stdout.matchAll(/^HTTP\/\S+ (\d+)[^\n]*\n/gm)].filter(m=>Number(m[1])>=200).at(-1), status=Number(block?.[1]);
 const html=stdout.slice(block?.index||0);
 const lang=html.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1];
 const canonical=html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
 const expectedLang=path.startsWith('/ka/')?'ka':'en';
 results.push({path,status,lang,canonical,ok:status===200&&lang===expectedLang&&canonical===base+path});
 if(status===429){console.log('Rate limited; stopped');break;}
 if(results.length%10===0)console.log('Checked '+results.length+' collection destinations');
 await new Promise(resolve=>setTimeout(resolve,2200));
}
fs.writeFileSync(dir+'/collection-http-verification.json',JSON.stringify(results,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({checked:results.length,passed:results.filter(r=>r.ok).length,failures:results.filter(r=>!r.ok)},null,2));
