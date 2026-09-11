import fs from 'node:fs';
const dir='backups/sku-restoration-2026-09-10';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const products=read(`${dir}/shopify-before.json`).products;
const woo=read(`${dir}/woocommerce-current.json`).rows;
const original=read('/Users/luka/projects/fitroom.ge-migration/state/private/shopify-catalog-map.json').products;
const catalog=fs.readFileSync('/Users/luka/projects/fitroom.ge-migration/exports/public/catalog-products.jsonl','utf8').trim().split('\n').map(JSON.parse);
const wooById=new Map(woo.map(p=>[String(p.id),p]));
const catalogById=new Map(catalog.map(p=>[String(p.source.woo_product_id),p]));
const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
const uniqueSku=p=>{const values=[...new Set((p?.skus??[]).filter(s=>norm(s)!==''))];return values.length===1?values[0]:null;};
const optionKey=values=>values.map(norm).sort().join('|');
const matches=[],rows=[],candidates=[];
for(const p of products){
  let entries=Object.entries(original).filter(([,m])=>m.shopify_product_id===p.id);
  let method='original_product_id';
  if(entries.length!==1){
    const mediaIds=new Set(p.media.nodes.map(m=>m.id));
    const scored=Object.entries(original).map(([id,m])=>({id,m,shared:Object.values(m.media??{}).filter(x=>mediaIds.has(x.shopify_file_id)).length})).filter(x=>x.shared>0);
    candidates.push({productId:p.id,title:p.title,handle:p.handle,mediaMatches:scored.map(x=>({wooId:x.id,shared:x.shared,handle:x.m.handle})),handleMatches:catalog.filter(c=>[c.source.handle,...c.source.old_handles??[]].includes(p.handle)).map(c=>c.source.woo_product_id)});
    // Candidate similarities are reported, not treated as authoritative identity.
    entries=[];method='unmatched';
  }
  const [wooId,m]=entries[0]??[];
  const parent=wooById.get(wooId),source=catalogById.get(wooId);
  matches.push({productId:p.id,title:p.title,status:p.status,wooId:wooId??null,method});
  for(const v of p.variants.nodes){
    const row={productId:p.id,title:p.title,handle:p.handle,status:p.status,variantId:v.id,variant:v.title,existingSku:v.sku,wooId:wooId??null,wooVariationId:null,matchMethod:method,sourceSku:null,parentSku:uniqueSku(parent),expectedSku:null,action:null,reason:null};
    if(!parent){row.action='review';row.reason='unmatched_product';rows.push(row);continue;}
    const keys=Object.entries(m.variants??{}).filter(([,x])=>x.shopify_variant_id===v.id).map(([key])=>key);
    let oldVariant=null;
    if(keys.length===1){
      oldVariant=source?.shopify.variants.find(x=>keys[0]==='simple' ? x.source.woo_variation_id===null : String(x.source.woo_variation_id??x.source.woo_product_id)===keys[0]);
      row.matchMethod='original_variant_id';
    }else{
      const matches=source?.shopify.variants.filter(x=>optionKey(x.shopify.optionValues.map(o=>o.name))===optionKey(v.selectedOptions.map(o=>o.value)))??[];
      if(matches.length===1){oldVariant=matches[0];row.matchMethod='original_product_id_exact_options';}
    }
    if(!oldVariant){row.action='review';row.reason='unmatched_variant';rows.push(row);continue;}
    row.wooVariationId=oldVariant.source.woo_variation_id??null;
    const current=wooById.get(String(row.wooVariationId??wooId));
    if(!current||(row.wooVariationId&&String(current.parentId)!==wooId)){row.action='review';row.reason='source_variant_missing_or_parent_changed';rows.push(row);continue;}
    row.sourceSku=uniqueSku(current);
    if((current.skus??[]).filter(s=>norm(s)).length>1||(parent.skus??[]).filter(s=>norm(s)).length>1){row.action='review';row.reason='multiple_source_sku_records';rows.push(row);continue;}
    if(row.sourceSku){row.expectedSku=row.sourceSku;row.reason='original_variant_sku';}
    else if(row.parentSku){
      const parts=v.selectedOptions.filter(o=>!(norm(o.name)==='title'&&norm(o.value)==='default title')).map(o=>o.value.normalize('NFKC').trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,''));
      if(parts.some(x=>!x)){row.action='review';row.reason='empty_option_suffix';rows.push(row);continue;}
      row.expectedSku=row.parentSku+(parts.length?'-'+parts.join('-'):'');row.reason=parts.length?'parent_sku_with_options_suffix':'parent_sku_simple_product';
    }
    if(!row.expectedSku){row.action='review';row.reason='no_woocommerce_sku';}
    else if(norm(v.sku)===''){row.action='fill';}
    else if(v.sku===row.expectedSku){row.action='unchanged_match';}
    else{row.action='report_mismatch';}
    rows.push(row);
  }
}
const existing=new Map();for(const r of rows){if(norm(r.existingSku)){const k=norm(r.existingSku);existing.set(k,[...(existing.get(k)??[]),r.variantId]);}}
const proposed=new Map();for(const r of rows.filter(r=>r.action==='fill')){const k=norm(r.expectedSku);proposed.set(k,[...(proposed.get(k)??[]),r.variantId]);}
for(const r of rows.filter(r=>r.action==='fill')){if(existing.has(norm(r.expectedSku))||proposed.get(norm(r.expectedSku)).length>1){r.action='review';r.reason='sku_collision';}}
const summary={products:products.length,variants:rows.length,actions:rows.reduce((a,r)=>(a[r.action]=(a[r.action]??0)+1,a),{}),reasons:rows.reduce((a,r)=>(a[r.reason]=(a[r.reason]??0)+1,a),{}),existingDuplicateSkus:[...existing].filter(([,ids])=>ids.length>1).map(([sku,variantIds])=>({sku,variantIds}))};
for(const [name,data] of Object.entries({audit:rows,plan:rows.filter(r=>r.action==='fill'),review:rows.filter(r=>['review','report_mismatch'].includes(r.action)),matches,candidates,summary}))fs.writeFileSync(`${dir}/${name}.json`,JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
console.log('Unmatched product candidates',JSON.stringify(candidates,null,2));
