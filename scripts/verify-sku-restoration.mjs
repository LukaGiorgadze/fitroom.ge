import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='backups/sku-restoration-2026-09-10';
const read=name=>JSON.parse(fs.readFileSync(`${dir}/${name}.json`,'utf8'));
const before=read('shopify-before').products,after=read('shopify-after').products,plan=read('plan'),audit=read('audit');
const afterById=new Map(after.map(p=>[p.id,p]));
const planById=new Map(plan.map(r=>[r.variantId,r]));
const sourceRows=new Map(read('woocommerce-current').rows.map(r=>[String(r.id),r]));
const original=JSON.parse(fs.readFileSync('/Users/luka/projects/fitroom.ge-migration/state/private/shopify-catalog-map.json','utf8')).products;
for(const r of plan){
  const mapping=original[r.wooId];assert.equal(mapping.shopify_product_id,r.productId);
  assert.equal(mapping.variants[String(r.wooVariationId)].shopify_variant_id,r.variantId);
  const source=sourceRows.get(String(r.wooVariationId)),parent=sourceRows.get(r.wooId);
  assert.equal(String(source.parentId),r.wooId);
  assert.equal(source.skus.filter(s=>s?.trim()).length,0);
  assert.deepEqual(parent.skus.filter(s=>s?.trim()),[r.parentSku]);
  const v=before.find(p=>p.id===r.productId).variants.nodes.find(v=>v.id===r.variantId);
  const suffix=v.selectedOptions.map(o=>o.value.normalize('NFKC').trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')).join('-');
  assert.equal(r.expectedSku,`${parent.skus.find(s=>s?.trim())}-${suffix}`);
}
assert.equal(after.length,before.length);
assert.equal(afterById.size,before.length);
assert.equal(audit.length,before.flatMap(p=>p.variants.nodes).length);
const changed=[],inventoryChanges=[];
for(const p of before){
  const a=afterById.get(p.id);assert.ok(a,`Missing product ${p.id}`);
  for(const key of ['title','handle','status','media'])assert.deepEqual(a[key],p[key],`${p.id} changed ${key}`);
  assert.equal(p.variants.pageInfo.hasNextPage,false);assert.equal(a.variants.pageInfo.hasNextPage,false);
  assert.equal(p.variants.nodes.length,a.variants.nodes.length);
  for(const v of p.variants.nodes){
    const n=a.variants.nodes.find(x=>x.id===v.id);assert.ok(n,`Missing variant ${v.id}`);
    for(const key of ['title','barcode','price','selectedOptions'])assert.deepEqual(n[key],v[key],`${v.id} changed ${key}`);
    if(n.inventoryQuantity!==v.inventoryQuantity)inventoryChanges.push({variantId:v.id,before:v.inventoryQuantity,after:n.inventoryQuantity});
    const expected=planById.get(v.id);
    if(expected){assert.ok(!v.sku?.trim());assert.equal(n.sku,expected.expectedSku);changed.push(expected);}
    else assert.equal(n.sku,v.sku,`Unplanned SKU change ${v.id}`);
  }
}
assert.equal(changed.length,plan.length);
const results=Array.from({length:14},(_,i)=>read(`result-${i}`));
const mutationRows=results.flatMap(r=>{assert.ok(!r.result.errors);return Object.values(r.result.data).flatMap(p=>{assert.equal(p.userErrors.length,0);return p.productVariants;});});
assert.equal(mutationRows.length,plan.length);
assert.equal(new Set(mutationRows.map(v=>v.id)).size,plan.length);
for(const r of plan)assert.equal(mutationRows.find(v=>v.id===r.variantId)?.sku,r.expectedSku);
for(const b of read('batches'))for(const [key,values] of Object.entries(b.variables).filter(([k])=>k.startsWith('v')))for(const v of values){assert.deepEqual(Object.keys(v).sort(),['id','inventoryItem']);assert.deepEqual(Object.keys(v.inventoryItem),['sku']);}
const coverage=read('status-coverage');assert.ok(!coverage.errors);for(const c of Object.values(coverage.data)){assert.equal(c.nodes.length,0);assert.equal(c.pageInfo.hasNextPage,false);}
const variants=after.flatMap(p=>p.variants.nodes.map(v=>({...v,productId:p.id,productTitle:p.title,status:p.status})));
const skus=new Map();for(const v of variants.filter(v=>v.sku?.trim())){const k=v.sku.normalize('NFKC').trim().toLowerCase();skus.set(k,[...(skus.get(k)??[]),v]);}
const duplicates=[...skus].filter(([,vs])=>vs.length>1).map(([sku,vs])=>({sku,variants:vs}));
for(const r of plan)assert.equal(skus.get(r.expectedSku.normalize('NFKC').trim().toLowerCase()).length,1);
const mismatches=audit.filter(r=>r.action==='report_mismatch');
const unresolved=audit.filter(r=>r.action==='review');
const remainingBlank=variants.filter(v=>!v.sku?.trim());
assert.ok(remainingBlank.every(v=>unresolved.some(r=>r.variantId===v.id)));
const summary={verifiedAt:new Date().toISOString(),products:after.length,variants:variants.length,statuses:after.reduce((a,p)=>(a[p.status]=(a[p.status]??0)+1,a),{}),filled:changed.length,productsUpdated:new Set(changed.map(r=>r.productId)).size,existingSkusPreserved:before.flatMap(p=>p.variants.nodes).filter(v=>v.sku?.trim()).length,existingMatching: audit.filter(r=>r.action==='unchanged_match').length,existingDifferences:mismatches.length,unmatchedProducts:new Set(unresolved.map(r=>r.productId)).size,unmatchedVariants:unresolved.length,remainingBlank:remainingBlank.length,existingDuplicateGroups:duplicates.length,newDuplicateSkus:0,inventoryChanges,allPlannedWritesVerified:true,noUnplannedSkuChanges:true,otherAuditedFieldsUnchanged:true};
fs.writeFileSync(`${dir}/verification.json`,JSON.stringify(summary,null,2)+'\n');
fs.writeFileSync(`${dir}/remaining-blanks.json`,JSON.stringify(remainingBlank,null,2)+'\n');
fs.writeFileSync(`${dir}/rollback.json`,JSON.stringify(changed.map(r=>({productId:r.productId,variantId:r.variantId,expectedCurrentSku:r.expectedSku,restoreSku:r.existingSku})),null,2)+'\n');
const escape=s=>String(s??'—').replaceAll('|','\\|').replaceAll('\n',' ');
const link=r=>`[${escape(r.title)}](https://admin.shopify.com/store/qsuqsb-c6/products/${r.productId.split('/').at(-1)})`;
const table=(headers,rows)=>'| '+headers.join(' | ')+' |\n| '+headers.map(()=>'---').join(' | ')+' |\n'+rows.map(r=>'| '+r.map(escape).join(' | ')+' |').join('\n');
let report=`# SKU restoration — September 10, 2026\n\nChecked all ${after.length} products and ${variants.length} variants: 153 active products, 12 draft, 0 archived, 0 unlisted. Source: read-only WooCommerce server database snapshot, matched through original migration product/variant IDs.\n\n## Result\n\n- Filled ${changed.length} previously blank SKUs on ${summary.productsUpdated} products using the WooCommerce parent SKU plus current variant option suffix, e.g. 932-4-S.\n- Preserved all ${summary.existingSkusPreserved} nonblank Shopify SKUs; ${summary.existingMatching} matched the expected value and ${mismatches.length} differed.\n- ${unresolved.length} variants across ${summary.unmatchedProducts} newer products have no confirmed WooCommerce match. Of these, ${remainingBlank.length} remain blank. No SKU was guessed.\n- ${duplicates.length} duplicate SKU groups already existed and were preserved; no new duplicates introduced.\n- Full post-write read verified every planned SKU and no other SKU changes. Titles, handles, statuses, media, variant options, prices and barcodes unchanged. Inventory quantity differences: ${inventoryChanges.length}.\n- Shopify Admin GraphQL schema validation and SKU-only mutations were used. No WooCommerce writes, theme changes, or product creation.\n\n## Existing SKU differences — left unchanged\n\nA proposed suffixed SKU differing from an existing unsuffixed parent SKU is a naming-convention difference, not automatically a wrong product code. Compare the WooCommerce parent and variant columns to distinguish these cases.\n\n`;
report+=table(['Product','Variant','Existing Shopify SKU','Woo variant SKU','Woo parent SKU','Expected SKU'],mismatches.map(r=>[link(r),r.variant,r.existingSku,r.sourceSku,r.parentSku,r.expectedSku]));
report+='\n\n## Products without confirmed WooCommerce matches — left unchanged\n\nOriginal product IDs, original media IDs, and historical handles did not establish a match. Their existing 512/513-series SKU codes also did not occur in the live WooCommerce SKU records. Similar titles are not proof of identity.\n\n';
const groups=[...new Set(unresolved.map(r=>r.productId))].map(id=>unresolved.filter(r=>r.productId===id));
report+=table(['Product','Status','Existing SKUs','Blank variants'],groups.map(rs=>[link(rs[0]),rs[0].status,rs.filter(r=>r.existingSku?.trim()).map(r=>`${r.variant}: ${r.existingSku}`).join(', '),rs.filter(r=>!r.existingSku?.trim()).map(r=>r.variant).join(', ')||'None']));
report+='\n\n## Existing duplicate SKUs — left unchanged\n\n';
report+=table(['SKU','Products and variants'],duplicates.map(d=>[d.sku,d.variants.map(v=>`${v.productTitle} / ${v.title} (${v.id.split('/').at(-1)})`).join('; ')]));
report+='\n\n## Audit files and rollback\n\n- `shopify-before.json` / `shopify-after.json`: complete catalog snapshots for audited fields.\n- `woocommerce-current.json`: live source product/variation SKUs, captured via SELECT only.\n- `audit.json`: all variants and their matching evidence/classification.\n- `plan.json` / `batches.json` / `result-*.json`: exact proposed writes, executed SKU-only inputs, preflight reads and API results.\n- `review.json` / `remaining-blanks.json`: unresolved matches and existing differences.\n- `verification.json`: full-scope post-write checks.\n- `rollback.json`: previous values for the 280 changed variants. Before rollback, re-read and restore only if the SKU still equals expectedCurrentSku; do not overwrite later edits. Rollback has not been executed.\n\nThe remaining nine blank variants need confirmed product identity or permission to derive their SKUs from their existing Shopify sibling variants instead of WooCommerce.\n';
fs.writeFileSync(`${dir}/README.md`,report);
console.log(JSON.stringify(summary,null,2));
