import fs from 'node:fs';
const dir='backups/tag-page-redirects-2026-09-09',base='https://qsuqsb-c6.myshopify.com';
const read=n=>JSON.parse(fs.readFileSync(dir+'/'+n+'.json'));
const norm=s=>decodeURIComponent(s).replace(/\/$/,'').toLowerCase();
const redirects=read('redirects-after'),before=read('redirects-before'),plan=read('plan'),sitemaps=read('sitemaps');
const expected=new Map(redirects.map(r=>[norm(r.path),r.target]));
const http=new Map(read('sitemap-http').map(r=>[norm(r.path),r]));
const dest=new Map([...read('destinations-http'),...read('final-destinations-http')].map(r=>[norm(r.path),r]));
const urls=[...new Set(sitemaps.sitemaps.filter(s=>!s.isIndex).flatMap(s=>s.urls))];
const rows=urls.map(url=>{const path=new URL(url).pathname,key=norm(path),h=http.get(key),target=expected.get(key);let result='unverified';
 if(h){if(path==='/'&&h.status===200)result='native-home';
 else if(key==='/ka/cart'&&h.status===200)result='native-cart';
 else if(key==='/ka/checkout'&&h.status===302&&h.location?.includes('/checkouts/'))result='native-checkout';
 else if(key==='/ka/shop'&&h.status===200)result='exception-native-shop-homepage';
 else if(h.status===301&&h.location&&target){const u=new URL(h.location,base);result=norm(u.pathname+u.search)===norm(target)?'verified-301':'unexpected-redirect';}
 else result='unexpected-response';}
 const destination=target?dest.get(norm(target)):null;
 let destinationResult=destination?.status===200?'verified-200':'unverified';
 if(path==='/'&&h?.status===200)destinationResult='native-home';
 if(destination?.status===302&&['/account','/checkout'].includes(target))destinationResult='native-handoff';
 return {url,target,status:h?.status,result,destinationResult,destinationStatus:destination?.status};});
const afterById=new Map(redirects.map(r=>[r.id,r]));const plannedIds=new Set(plan.map(p=>p.id));
const summary={capturedAt:new Date().toISOString(),sitemapEntries:sitemaps.sitemaps.filter(s=>!s.isIndex).flatMap(s=>s.urls).length,uniqueUrls:urls.length,checked:rows.filter(r=>r.status).length,results:Object.fromEntries([...new Set(rows.map(r=>r.result))].map(k=>[k,rows.filter(r=>r.result===k).length])),targetResults:Object.fromEntries([...new Set(rows.map(r=>r.destinationResult))].map(k=>[k,rows.filter(r=>r.destinationResult===k).length])),updates:plan.length,updateMismatches:plan.filter(p=>afterById.get(p.id)?.target!==p.target),unrelatedChanges:before.filter(r=>!plannedIds.has(r.id)&&afterById.get(r.id)?.target!==r.target),uniqueDestinations:new Set(rows.map(r=>r.target).filter(Boolean)).size,exceptions:rows.filter(r=>r.result.startsWith('exception')||r.result.startsWith('unexpected')||r.result==='unverified'||(r.target&&r.destinationResult==='unverified'))};
fs.writeFileSync(dir+'/sitemap-audit.json',JSON.stringify(rows,null,2)+'\n');fs.writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({...summary,exceptions:summary.exceptions.length},null,2));
