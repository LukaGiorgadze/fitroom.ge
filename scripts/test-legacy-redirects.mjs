import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run = promisify(execFile);
const dir='backups/redirect-audit-2026-09-09';
const base='https://qsuqsb-c6.myshopify.com';
const cookies='/private/tmp/fitroom-redirect-audit.cookies';
const read=n=>JSON.parse(fs.readFileSync(dir+'/'+n,'utf8'));
const save=(n,d)=>fs.writeFileSync(dir+'/'+n,JSON.stringify(d,null,2)+'\n',{mode:0o600});
async function get(url,headersOnly=false){
  const args=['-sS','--max-time','25','-b',cookies,'-D','-',...(headersOnly?['-o','/dev/null']:[]),url];
  const {stdout}=await run('curl',args,{maxBuffer:5*1024*1024});
  const blocks=[...stdout.matchAll(/^HTTP\/\S+ (\d+)[^\r\n]*\r?\n/gm)];
  const final=blocks.filter(b=>Number(b[1])>=200).at(-1);
  const response=stdout.slice(final?.index ?? 0);
  const split=response.indexOf('\r\n\r\n');
  return {status:Number(final?.[1]),location:response.slice(0,split).match(/^location:\s*(.+)$/im)?.[1].trim(),body:headersOnly?'':response.slice(split+4)};
}
const matches=read('product-id-matches.json');
const products=read('products-before.json');
const jobs=[];
for(const m of matches.filter(m=>m.status==='ACTIVE')){
  const p=products.find(p=>p.id===m.shopifyId);
  const ka=p.translations.find(t=>t.key==='handle')?.value || p.handle;
  for(const prefix of ['/ka/p/','/en/p/','/p/']){
    const target=(prefix==='/ka/p/'?'/ka/products/'+ka:'/products/'+p.handle);
    jobs.push({kind:'redirect',path:prefix+m.oldHandle+'/',target,productId:p.id});
  }
  for(const [locale,target] of [['en','/products/'+p.handle],['ka','/ka/products/'+ka]]) jobs.push({kind:'destination',path:target,locale,productId:p.id});
}
if(process.argv.includes('--sample')) jobs.splice(10);
const results=[];let cursor=0;let throttled=false;
await Promise.all(Array.from({length:1},async()=>{
  while(cursor<jobs.length&&!throttled){
    const job=jobs[cursor++];
    try{
      const r=await get(base+job.path,job.kind==='redirect');
      if(r.status===429){throttled=true;results.push({...job,status:429,ok:false,blocked:'rate-limited; crawl stopped'});break;}
      if(job.kind==='redirect') results.push({...job,status:r.status,location:r.location,ok:r.status===301 && r.location && new URL(r.location,base).pathname===job.target});
      else{
        const lang=r.body.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1];
        const canonical=r.body.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
        const id=r.body.match(/"product":\{"id":(\d+)/)?.[1];
        results.push({...job,status:r.status,lang,canonical,renderedProductId:id,ok:r.status===200&&lang===job.locale&&canonical===base+job.path&&job.productId.endsWith('/'+id)});
      }
    }catch(e){results.push({...job,ok:false,error:e.message});}
    if(results.length%50===0)console.log('Checked '+results.length+'/'+jobs.length);
    await new Promise(resolve=>setTimeout(resolve,1500));
  }
}));
const suffix=process.argv.includes('--sample')?'-sample':'-retry';
save('http-verification'+suffix+'.json',results);
const summary={planned:jobs.length,total:results.length,passed:results.filter(r=>r.ok).length,failed:results.filter(r=>!r.ok).length,throttled,failures:results.filter(r=>!r.ok)};
save('http-verification-summary'+suffix+'.json',summary);console.log(JSON.stringify({...summary,failures:summary.failures.slice(0,3)},null,2));
