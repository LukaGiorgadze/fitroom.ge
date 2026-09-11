import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile),dir='backups/tag-page-redirects-2026-09-09',base='https://qsuqsb-c6.myshopify.com';
const read=n=>JSON.parse(fs.readFileSync(dir+'/'+n+'.json'));
const mode=process.argv[2]||'destinations',out=dir+'/'+mode+'-http.json';
const redirects=read(fs.existsSync(dir+'/redirects-after.json')?'redirects-after':'redirects-before');
const plan=read('plan');const norm=s=>decodeURIComponent(s).replace(/\/$/,'').toLowerCase();
const map=new Map(redirects.map(r=>[norm(r.path),r.target]));for(const p of plan)map.set(norm(p.path),p.target);
let jobs;
if(mode==='destinations')jobs=[...new Set([...plan.map(p=>p.target),...read('tag-matches').map(p=>p.target)])].map(path=>({path}));
else if(mode==='final-destinations'){const sm=read('sitemaps');const prior=read('destinations-http');const passed=new Set(prior.filter(r=>r.ok).map(r=>r.path));jobs=[...new Set(sm.sitemaps.filter(s=>!s.isIndex).flatMap(s=>s.urls).map(u=>map.get(norm(new URL(u).pathname))).filter(Boolean))].filter(p=>!passed.has(p)).map(path=>({path}));}
else {const sm=read('sitemaps');jobs=[...new Set(sm.sitemaps.filter(s=>!s.isIndex).flatMap(s=>s.urls))].map(url=>({path:new URL(url).pathname,target:map.get(norm(new URL(url).pathname))||null}));}
const results=fs.existsSync(out)?JSON.parse(fs.readFileSync(out)):[];const done=new Set(results.filter(r=>r.status!==429).map(r=>r.path));
for(const job of jobs){if(done.has(job.path))continue;
 try{const {stdout}=await run('curl',['-sS','--max-time','30','-b','/private/tmp/fitroom-tags.cookies','-D','-',base+job.path],{maxBuffer:8*1024*1024});
 const block=[...stdout.matchAll(/^HTTP\/\S+ (\d+)[^\n]*\n/gm)].filter(m=>Number(m[1])>=200).at(-1);const status=Number(block?.[1]);const html=stdout.slice(block?.index||0);const location=html.match(/^location:\s*(.+)$/im)?.[1].trim();const canonical=html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];const lang=html.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1];
 const main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0]||html;
 const products=[...new Set([...main.matchAll(/\/products\/([^"?\s<>]+)/g)].map(m=>m[1]))];
 const ok=mode!=='sitemap'?status===200&&!canonical?.includes('/password'):(job.path==='/'?status===200:status===301&&location&&(norm(new URL(location,base).pathname+new URL(location,base).search)===norm(job.target||'')));
 results.push({...job,status,location,canonical,lang,productLinks:products.length,ok:!!ok});fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
 if(status===429){console.log('Rate limited; saved progress and stopped.');break;}
 }catch(e){results.push({...job,error:e.message,ok:false});fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');}
 if(results.length%20===0)console.log(JSON.stringify({mode,checked:results.length,total:jobs.length,failures:results.filter(r=>!r.ok).length}));
 await new Promise(r=>setTimeout(r,mode==='sitemap'?250:2200));
}
console.log(JSON.stringify({mode,total:jobs.length,checked:results.length,passed:results.filter(r=>r.ok).length,failures:results.filter(r=>!r.ok)},null,2));
