import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const index='https://fitroom.ge/sitemap_index.xml';
const queue=[index], seen=new Set(), results=[];
while(queue.length&&seen.size<25){
  const url=queue.shift();if(seen.has(url))continue;seen.add(url);
  if(new URL(url).hostname!=='fitroom.ge')throw Error('Unexpected sitemap host');
  const xml=execFileSync('curl',['-fsSL','--max-time','25',url],{encoding:'utf8',maxBuffer:12*1024*1024});
  const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/gs)].map(m=>m[1].replaceAll('&amp;','&'));
  const isIndex=xml.includes('<sitemapindex');results.push({url,isIndex,urls});
  if(isIndex)queue.push(...urls);
}
fs.writeFileSync(process.argv[2]||'backups/redirect-audit-2026-09-09/woocommerce-sitemaps.json',JSON.stringify({capturedAt:new Date().toISOString(),complete:queue.length===0,sitemaps:results},null,2)+'\n',{mode:0o600});
console.log(JSON.stringify(results.map(x=>({url:x.url,isIndex:x.isIndex,urls:x.urls.length})),null,2));
