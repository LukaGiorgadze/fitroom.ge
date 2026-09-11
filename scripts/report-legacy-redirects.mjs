import fs from 'node:fs';
const dir='backups/redirect-audit-2026-09-09';
const read=n=>JSON.parse(fs.readFileSync(dir+'/'+n,'utf8'));
const save=(n,d)=>fs.writeFileSync(dir+'/'+n,JSON.stringify(d,null,2)+'\n',{mode:0o600});
const norm=p=>decodeURIComponent(p).replace(/\/+$/,'').toLowerCase()||'/';
const redirects=read('redirects-after.json');
const byPath=new Map(redirects.map(r=>[norm(r.path),r]));
const matches=read('product-id-matches.json');
const missing=read('missing-original-products.json');
const content=read('content-before.json');
const livePages=new Set(content.pages.nodes.filter(p=>p.isPublished).map(p=>p.handle));
const liveCollections=new Set(content.collections.nodes.map(p=>p.handle));
const inventory=[];
for(const sm of read('woocommerce-sitemaps.json').sitemaps.filter(s=>!s.isIndex))for(const url of sm.urls){
 const p=norm(new URL(url).pathname),r=byPath.get(p);
 let classification='needs-review';let reason='Native, policy, account or removed page requires verification';
 const product=p.match(/^\/(?:ka\/|en\/)?p\/(.+)$/);
 if(p==='/'){classification='native-homepage';reason='Same root URL';}
 else if(product){
   const m=matches.find(m=>norm(m.oldHandle)===product[1]);
   classification=m?'exact-product-mapping':'missing-product-destination';
   reason=m?'Original Woo ID and live Shopify ID match':'Imported Shopify product no longer exists; replacement/category decision needed';
 }else if(/^\/(?:ka\/|en\/)?tag\//.test(p)){classification='tag-review';reason='Old tag destinations may be empty; validate current tag membership and locale';}
 else if(r){
   const t=r.target.replace(/^\/(ka|en)\//,'/').match(/^\/(pages|collections)\/([^/]+)$/);
   if(t&&(t[1]==='pages'?livePages:liveCollections).has(t[2])){classification='existing-content-destination';reason='Destination exists in current Admin catalog; HTTP verification pending';}
 }
 inventory.push({url,path:new URL(url).pathname,classification,reason,redirectId:r?.id,target:r?.target});
}
save('remaining-url-review.json',inventory);
const checks=[];
for(const m of matches){for(const prefix of ['/ka/p/','/en/p/','/p/']){
 const p=read('products-before.json').find(p=>p.id===m.shopifyId);
 const ka=p.translations.find(t=>t.key==='handle')?.value||p.handle;
 const target=prefix==='/ka/p/'?'/ka/products/'+ka:'/products/'+p.handle;
 const r=byPath.get(norm(prefix+m.oldHandle));
 checks.push({path:prefix+m.oldHandle,target,ok:r?.target===target});
}}
save('all-matched-product-rule-verification.json',checks);
console.log(JSON.stringify({sitemapUrlClassifications:inventory.reduce((a,x)=>(a[x.classification]=(a[x.classification]||0)+1,a),{}),matchedProductRules:checks.length,matchedProductRulesPassed:checks.filter(c=>c.ok).length,missingPublished:missing.filter(x=>x.wooStatus==='publish').length},null,2));
