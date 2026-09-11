import fs from 'node:fs';
const dir='backups/tag-page-redirects-2026-09-09';
const read=p=>JSON.parse(fs.readFileSync(p));
const redirects=read(dir+'/redirects-before.json'), data=read(dir+'/content-before.json');
const norm=s=>decodeURIComponent(s).toLowerCase().replace(/\/$/,'');
const tagHandle=s=>s.toLowerCase().replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-|-$/g,'');
const liveTags=new Map();
for(const p of data.products.nodes.filter(p=>p.status==='ACTIVE'))for(const t of p.tags){const h=tagHandle(t);liveTags.set(h,(liveTags.get(h)||0)+1);}
const source=fs.readFileSync('/Users/luka/projects/fitroom.ge-migration/exports/public/catalog-products.jsonl','utf8').trim().split('\n').map(JSON.parse).map(x=>x.source);
const memberships=new Map();for(const p of source)for(const t of p.tags){const k=norm(t.slug);if(!memberships.has(k))memberships.set(k,[]);memberships.get(k).push(p);}
function category(s){
 if(s==='იასამნისფერი-სავარჯიშო-მ'||s==='ფიტრუმი')return 'tops';
 if(s==='საზაფხულო')return 'workout-sets';
 if(/long-sleeve|long sleeve|longsleeve/.test(s))return 'long-sleeve-tops';
 if(/t-shirt|jacket|hoodie/.test(s))return 't-shirts-and-jackets';
 if(/leggings|jeggings/.test(s))return /push-up/.test(s)?'push-up-leggings':'leggings';
 if(/\bset\b/.test(s))return 'workout-sets';
 if(/sports-bra|sports bra/.test(s))return 'sports-bras-and-tops';
 if(/\btop\b/.test(s))return 'tops';
 if(/shorts/.test(s))return 'shorts';
 if(/კომბ|კომმბ|jumpsuit/.test(s))return 'jumpsuits';
 if(/ორე|ორელ|კომპლექტ|სეტი|სამეულ|ზედა-და-ქვ/.test(s))return 'workout-sets';
 if(/კაბა|ჩოგბურთის-შორტ/.test(s))return 'skirt-shorts';
 if(/ელასტ|ლეგინ|შარვალ|შლაქს/.test(s))return /შლაქს/.test(s)?'flared-leggings':/გარეშე|სადა/.test(s)?'classic-leggings':/push-up|ფუშა/.test(s)?'push-up-leggings':'leggings';
 if(/შორტ/.test(s))return /push-up|ფუშა/.test(s)?'push-up-shorts':'shorts';
 if(/გრძელმკლავ|გრძელოი|გრძელი.*(ზედა|მაისური)/.test(s))return 'long-sleeve-tops';
 if(/ბრა|ბიუსჰალტერ|ბიუსტჰალტერ/.test(s))return 'sports-bras-and-tops';
 if(/მოსაცმელ|კაპიუშონ|ელვიანი-ზედა|ზედა-ელვით|დათბილულ/.test(s))return 't-shirts-and-jackets';
 if(/ზედა|ტოპ|მაისურ|ბოლერო/.test(s))return 'tops';
 if(/აქსესუარ|towel|ბოთლ|ხელთათმან|აბადოკ|რეზინ|ლენტი|მათარა|პირსახოც|ჩანთა|შეიკერ|წინდა|საცვალი|თეთრეული|ფირფიტ|იოგას-ბლოკი|ლახტი|თმის-|თავზე-/.test(s))return 'accessories';
 if(/ჰუდი/.test(s))return 't-shirts-and-jackets';
 return null;
}
const tagMatches=[],review=[],plan=[];
for(const r of redirects){const m=norm(r.path).match(/^\/(?:ka\/|en\/)?tag\/(.+)$/);if(!m)continue;const slug=m[1],prefix=r.path.startsWith('/ka/')?'/ka':'';let dest,reason;
 if(liveTags.has(slug)){dest='/collections/all/'+encodeURIComponent(slug);reason='Exact tag retained on '+liveTags.get(slug)+' active products';}
 else {let c=category(slug);reason=({'იასამნისფერი-სავარჯიშო-მ':'Truncated tag: original members are two crop tops','ფიტრუმი':'Original brand-tag members are tops and jackets; broad tops collection','საზაფხულო':'Original summer-tag members: six sets and one jacket; workout-sets fallback'})[slug]||'Tag explicitly describes product category';if(!c){const ps=memberships.get(slug)||[];const cs=[...new Set(ps.map(p=>category(decodeURIComponent(p.handle))||category(p.title.toLowerCase())).filter(Boolean))];if(cs.length===1){c=cs[0];reason='All classified original tag members share category';}}
 if(c)dest='/collections/'+c;else if(['სადა','უნაკერო','ომბრე'].includes(slug)){const term={'სადა':'Classic','უნაკერო':'Seamless','ომბრე':'Ombre'}[slug];const hits=data.products.nodes.filter(p=>p.status==='ACTIVE'&&p.title.toLowerCase().includes(term.toLowerCase()));if(hits.length){dest='/search?q='+term+'&type=product';reason='Style search with '+hits.length+' active title matches';}else if(slug==='ომბრე'){dest='/collections/workout-sets';reason='Discontinued ombre style: three of four original members were workout sets';}}
 if(!dest){review.push({path:r.path,slug,members:(memberships.get(slug)||[]).map(p=>({id:p.woo_product_id,title:p.title,handle:p.handle})).slice(0,8)});continue;}}
 const target=prefix+dest;tagMatches.push({path:r.path,target,reason});if(r.target!==target)plan.push({...r,previousTarget:r.target,target,reason});
}
const pageTargets={'how-to-place-an-order':'/pages/faqs','pre-order-terms-and-conditions':'/pages/contact','order-terms-and-conditions':'/pages/contact','manage-profile':'/account','delete-account':'/pages/contact','privacy-policy':'/policies/privacy-policy','payment-and-delivery':'/policies/shipping-policy','return-policy':'/policies/refund-policy','rules-conditions':'/policies/refund-policy','shop':'/collections/all','my-account':'/account','cart':'/cart','checkout':'/checkout','wishlist':'/collections/all'};
for(const r of redirects){const m=r.path.match(/^\/(?:ka\/|en\/)?([^/]+)\/?$/);if(!m||!pageTargets[m[1]])continue;const base=pageTargets[m[1]],target=(r.path.startsWith('/ka/')&&!['/account','/checkout'].includes(base)?'/ka':'')+base;if(target!==r.target)plan.push({...r,previousTarget:r.target,target,reason:m[1]==='wishlist'?'Wishlist is unavailable: shopping catalog fallback':m[1].includes('terms')?'Removed preorder terms: contact support, not replacement legal terms':'Closest existing help, policy or native destination'});}
for(const p of plan.filter(p=>norm(p.path)===norm(p.target)))plan.splice(plan.indexOf(p),1);
for(const [name,d] of Object.entries({'tag-matches':tagMatches,review,plan}))fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(d,null,2)+'\n');
console.log(JSON.stringify({matched:tagMatches.length,updates:plan.length,review:[...new Map(review.map(x=>[x.slug,x])).values()]},null,2));
