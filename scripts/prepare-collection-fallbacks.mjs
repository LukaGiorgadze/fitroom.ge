import fs from 'node:fs';
const dir='backups/collection-fallback-2026-09-09';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(n,d)=>fs.writeFileSync(dir+'/'+n,JSON.stringify(d,null,2)+'\n',{mode:0o600});
const woo=read(dir+'/woocommerce-categories.json');
const live=read(dir+'/products-before.json');
const imported=read('/Users/luka/projects/fitroom.ge-migration/state/private/shopify-catalog-map.json').products;
const original=fs.readFileSync('/Users/luka/projects/fitroom.ge-migration/exports/public/catalog-products.jsonl','utf8').trim().split('\n').map(JSON.parse);
const collections=new Map(read(dir+'/collections-before.json').map(c=>[c.handle,c]));
const redirects=read(dir+'/redirects-before.json');
const norm=s=>decodeURIComponent(s).replace(/\/+$/,'').toLowerCase();
const byPath=new Map(redirects.map(r=>[norm(r.path),r]));
const liveIds=new Set(live.map(p=>p.id));
const liveHandles=new Set(live.filter(p=>p.status==='ACTIVE').map(p=>norm(p.handle)));
const slugOwners=new Map();
for(const w of woo)for(const slug of [w.slug,...w.oldSlugs].filter(Boolean)){
  const key=norm(slug);if(!slugOwners.has(key))slugOwners.set(key,new Set());slugOwners.get(key).add(w.wooId);
}
const currentSlugOwner=new Map(woo.map(w=>[norm(w.slug),w.wooId]));
const mappings=[],review=[],changes=[],unchanged=[];
function choose(w){
  const cats=new Set(w.categories.map(c=>c.slug));
  const text=(w.slug+' '+w.title).toLowerCase();
  const push=cats.has('push-up-leggings')||/push[- ]?up|პუშ.?აპ/.test(text);
  const short=/short|შორტ/.test(text);
  const legging=/legging|leging|ლეგინს|ლეგინზ|ელასტიკ/.test(text);
  if(w.wooId===5604 && w.primaryCategoryId==='51' && cats.has('push-up-leggings') && /push-up-leggings/.test(w.slug)) return {handle:'push-up-leggings',reason:'Reviewed category conflict: primary category is leggings; title and slug explicitly say push-up leggings; accessory tag disregarded'};
  if(cats.has('accessories')&&cats.size>1)return {reason:'Accessory/clothing category conflict'};
  if(cats.has('sets')){
    if(short)return {handle:push?'push-up-short-sets':'classic-short-sets',reason:'Original sets category + explicit shorts type; push-up category/title when present'};
    if(legging)return {handle:push?'push-up-leggings-sets':'classic-leggings-sets',reason:'Original sets category + explicit leggings type; push-up category/title when present'};
    return {handle:'workout-sets',reason:'Original sets category; no reliable narrower set type'};
  }
  if(cats.has('jumpsuits'))return {handle:/dress|კაბა/.test(text)?'dresses':'jumpsuits',reason:'Original jumpsuits category; explicit dress wording when present'};
  if(cats.has('shorts'))return {handle:/skirt|ქვედაბოლო/.test(text)?'skirt-shorts':push?'push-up-shorts':'classic-shorts',reason:'Original shorts category + skirt/push-up type when present'};
  if(cats.has('classic-fit-leggings')||cats.has('push-up-leggings'))return {handle:/flared|შლაქს|კლოშ/.test(text)?'flared-leggings':push?'push-up-leggings':'classic-leggings',reason:'Original leggings categories + flared/push-up type when present'};
  if(cats.has('tops')){
    if(/long[- ]?sleeve|longsleeve|გრძელმკლავ/.test(text))return {handle:'long-sleeve-tops',reason:'Original tops category + long-sleeve wording'};
    if(/t-shirt|tshirt|jacket|hoodie|pullover|სვიტ|ჟაკეტ|ქურთუკ/.test(text))return {handle:'t-shirts-and-jackets',reason:'Original tops category + T-shirt/jacket wording'};
    if(/bra\b|crop[- ]?top|ბიუსტ/.test(text))return {handle:'sports-bras-and-tops',reason:'Original tops category + bra/crop-top wording'};
    return {handle:'tops',reason:'Original tops category; no reliable narrower type'};
  }
  if(cats.has('accessories'))return {handle:'accessories',reason:'Original accessories category'};
  return {reason:'No supported category'};
}
for(const w of woo){
 const prior=imported[String(w.wooId)];
 if(!prior||liveIds.has(prior.shopify_product_id))continue;
 const chosen=choose(w), c=collections.get(chosen.handle);
 if(!c||!c.products.nodes.some(p=>p.status==='ACTIVE')||!c.resourcePublications.nodes.some(p=>p.isPublished&&p.publication.name==='Online Store')){review.push({...w,...chosen,reason:chosen.reason+'; no verified nonempty published destination'});continue;}
 const kaHandle=c.translations.find(t=>t.key==='handle')?.value||c.handle;
 const mapping={wooId:w.wooId,title:w.title,slug:w.slug,oldSlugs:w.oldSlugs,originalShopifyId:prior.shopify_product_id,categories:w.categories,primaryCategoryId:w.primaryCategoryId,collectionId:c.id,collectionHandle:c.handle,reason:chosen.reason};mappings.push(mapping);
 const historic=original.find(p=>p.source.woo_product_id===w.wooId)?.source;
 for(const slug of new Set([w.slug,prior.handle,...w.oldSlugs,...(historic?.old_handles||[])].filter(Boolean))){
   if(/__trashed/.test(slug))continue;
   if(norm(slug)!==norm(w.slug)&&decodeURIComponent(slug).length<3){review.push({wooId:w.wooId,slug,reason:'Generic short historical alias excluded after safety review; no redirect created'});continue;}
   const owner=currentSlugOwner.get(norm(slug));
   if((owner&&owner!==w.wooId)||(slugOwners.get(norm(slug))?.size>1&&norm(slug)!==norm(w.slug))){review.push({wooId:w.wooId,slug,reason:'Historical slug is shared with another Woo product; skipped alias'});continue;}
   for(const prefix of ['/ka/p/','/en/p/','/p/']){
     const source=prefix+slug,existing=byPath.get(norm(source));
     const target=(prefix==='/ka/p/'?'/ka/collections/'+kaHandle:'/collections/'+c.handle);
     const existingProduct=existing?.target.match(/^\/(?:en\/|ka\/)?products\/([^/?#]+)/)?.[1];
     if(existingProduct&&liveHandles.has(norm(existingProduct))){review.push({wooId:w.wooId,path:source,reason:'Preserved redirect to an existing active Shopify product',existing});continue;}
     if(existing && !/^\/(en\/|ka\/)?products\//.test(existing.target)&&existing.target!==target){review.push({wooId:w.wooId,path:source,reason:'Existing non-product destination requires review',existing});continue;}
     const entry={wooId:w.wooId,kind:existing?'update':'create',id:existing?.id,path:existing?.path||source,previousTarget:existing?.target,target,collectionId:c.id};
     if(existing?.target===target)unchanged.push(entry);else changes.push(entry);
   }
 }
}
const grouped=new Map();for(const c of changes){const k=norm(c.path);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(c);}
const plan=[];for(const [p,cs]of grouped){if(new Set(cs.map(c=>c.target)).size>1){review.push({path:p,reason:'Conflicting proposed destinations',candidates:cs});continue;}plan.push(cs[0]);}
const updates=plan.filter(p=>p.kind==='update'),creates=plan.filter(p=>p.kind==='create');
save('product-collection-matches.json',mappings);save('review.json',review);save('plan.json',plan);save('rollback-plan.json',updates.map(p=>({id:p.id,path:p.path,target:p.previousTarget,replaces:p.target})));
for(const [name,rows]of [['updates',updates.map(p=>({id:p.id,urlRedirect:{target:p.target}}))],['creates',creates.map(p=>({urlRedirect:{path:p.path,target:p.target}}))]]) fs.writeFileSync(dir+'/'+name+'.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{mode:0o600});
const summary={eligiblePublishedProducts:woo.filter(w=>imported[String(w.wooId)]&&!liveIds.has(imported[String(w.wooId)].shopify_product_id)).length,mappedProducts:mappings.length,updates:updates.length,creates:creates.length,unchanged:unchanged.length,review:review.length,collections:mappings.reduce((a,m)=>(a[m.collectionHandle]=(a[m.collectionHandle]||0)+1,a),{})};save('summary.json',summary);console.log(JSON.stringify(summary,null,2));console.log('REVIEW',JSON.stringify(review.map(r=>({wooId:r.wooId,title:r.title,slug:r.slug,reason:r.reason})),null,2));
