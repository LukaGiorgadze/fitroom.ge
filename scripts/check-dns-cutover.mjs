import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir='backups/dns-cutover-2026-09-09',base='https://fitroom.ge';
const paths=['/','/ka/','/products/push-up-leggings-bomby-black','/ka/products/push-up-leggings-bomby-black','/ka/p/push-up-leggings-bomby-black/','/ka/p/leggings-blue-sky-butterfly/','/ka/tag/fitness-towel/','/ka/how-to-place-an-order/','/sitemap.xml'];
const results=[];
for(const path of paths){
 try{const raw=execFileSync('curl',['-sS','-L','--max-redirs','8','--max-time','30','--resolve','fitroom.ge:443:23.227.38.65','-D','-',base+path],{encoding:'utf8',maxBuffer:10*1024*1024});
 const heads=[...raw.matchAll(/^HTTP\/\S+ (\d+)[^\n]*\n/gm)].filter(x=>+x[1]>=200);const status=+heads.at(-1)?.[1],last=raw.slice(heads.at(-1)?.index||0);
 results.push({path,status,hops:heads.map((h,i)=>{const t=raw.slice(h.index,heads[i+1]?.index||raw.length);return {status:+h[1],location:t.match(/^location:\s*(.+)$/im)?.[1].trim()};}),canonical:last.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1],lang:last.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1],ok:status===200});
 }catch(e){results.push({path,ok:false,error:e.message.slice(0,200)});}
}
fs.writeFileSync(dir+'/http-verification.json',JSON.stringify({checkedAt:new Date().toISOString(),method:'TLS-validated requests pinned to Shopify IPv4; public resolver caches may still serve WooCommerce',results},null,2)+'\n');console.log(JSON.stringify(results,null,2));
