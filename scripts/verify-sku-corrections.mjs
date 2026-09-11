import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='backups/sku-corrections-2026-09-10';
const read=n=>JSON.parse(fs.readFileSync(`${dir}/${n}.json`,'utf8'));
const before=read('before').data.nodes,after=read('after').data.nodes,plan=read('plan');
const result=read('variant-result').result;
assert.ok(!result.errors);assert.ok(!read('after').errors);
const written=Object.values(result.data).flatMap(r=>{assert.equal(r.userErrors.length,0);return r.productVariants;});
assert.equal(written.length,14);assert.equal(new Set(written.map(v=>v.id)).size,14);
assert.equal(after.length,12);assert.equal(before.length,12);
let changed=0;
for(const p of before){
  const a=after.find(x=>x.id===p.id);assert.ok(a);
  assert.equal(a.variants.pageInfo.hasNextPage,false);assert.equal(a.metafields.pageInfo.hasNextPage,false);
  for(const field of ['title','handle','status'])assert.equal(a[field],p[field]);
  const parent=a.metafields.nodes.filter(m=>m.namespace==='custom'&&m.key==='parent_sku');
  assert.equal(parent.length,1);assert.equal(parent[0].value,plan.find(r=>r.productId===p.id).parentSku);assert.equal(parent[0].type,'single_line_text_field');
  assert.deepEqual(a.metafields.nodes.filter(m=>m.id!==parent[0].id),p.metafields.nodes);
  assert.equal(a.variants.nodes.length,p.variants.nodes.length);
  for(const v of p.variants.nodes){
    const n=a.variants.nodes.find(x=>x.id===v.id);assert.ok(n);
    const r=plan.find(r=>r.variantId===v.id);
    if(r){assert.equal(v.sku,r.existingSku);assert.equal(n.sku,r.sourceSku||r.expectedSku);assert.equal(written.find(w=>w.id===v.id).sku,n.sku);changed++;}
    else assert.equal(n.sku,v.sku);
    const withoutSku=({sku,...rest})=>rest;assert.deepEqual(withoutSku(n),withoutSku(v));
  }
}
assert.equal(changed,14);
const all=read('all-products-after').products;
const earlier=JSON.parse(fs.readFileSync('backups/sku-restoration-2026-09-10/shopify-after.json','utf8')).products;
assert.equal(all.length,earlier.length);
const norm=s=>s?.normalize('NFKC').trim().toLowerCase();
const skus=new Map();let blank=0;
for(const p of all){
  const old=earlier.find(x=>x.id===p.id);assert.ok(old);
  assert.equal(p.variants.pageInfo.hasNextPage,false);
  assert.equal(p.variants.nodes.length,old.variants.nodes.length);
  for(const v of p.variants.nodes){
    const r=plan.find(r=>r.variantId===v.id);assert.equal(v.sku,r?(r.sourceSku||r.expectedSku):old.variants.nodes.find(x=>x.id===v.id)?.sku);
    const k=norm(v.sku);if(!k){blank++;continue;}skus.set(k,[...(skus.get(k)??[]),v.id]);
  }
}
const duplicates=[...skus].filter(([,ids])=>ids.length>1);assert.equal(duplicates.length,0);assert.equal(blank,9);
const pr=read('parent-result');assert.equal(pr.definition.data.metafieldDefinitionCreate.userErrors.length,0);assert.equal(pr.result.data.metafieldsSet.userErrors.length,0);
const summary={verifiedAt:new Date().toISOString(),correctedVariants:changed,products:after.length,parentSkusSaved:12,wooVariantSkusUsed:plan.filter(r=>r.sourceSku).length,expectedSuffixedSkusUsed:plan.filter(r=>!r.sourceSku).length,duplicateVariantSkuGroups:duplicates.length,remainingUnmatchedBlankVariants:blank,allProductsChecked:all.length,allVariantsChecked:all.flatMap(p=>p.variants.nodes).length,otherFieldsUnchangedOnAffectedProducts:true,unrelatedVariantSkusUnchanged:true,parentField:'custom.parent_sku',definitionId:pr.definition.data.metafieldDefinitionCreate.createdDefinition.id};
fs.writeFileSync(`${dir}/verification.json`,JSON.stringify(summary,null,2)+'\n');
fs.writeFileSync(`${dir}/rollback.json`,JSON.stringify({variants:plan.map(r=>({productId:r.productId,variantId:r.variantId,expectedCurrentSku:r.sourceSku||r.expectedSku,restoreSku:r.existingSku})),createdParentMetafields:pr.result.data.metafieldsSet.metafields,createdDefinition:pr.definition.data.metafieldDefinitionCreate.createdDefinition},null,2)+'\n');
const rows=plan.map(r=>`| [${r.title}](https://admin.shopify.com/store/qsuqsb-c6/products/${r.productId.split('/').at(-1)}) | ${r.variant} | ${r.existingSku} | ${r.sourceSku||r.expectedSku} | ${r.parentSku} |`);
fs.writeFileSync(`${dir}/README.md`,`# SKU differences corrected — September 10, 2026\n\nAll 14 previously reported SKU differences are resolved across 12 products.\n\n- 1 variant uses its exact WooCommerce variant SKU.\n- 13 variants use the expected parent-SKU-plus-size fallback because WooCommerce had no variant SKU.\n- All 12 parent SKUs are stored as merchant-owned product metafields: **Parent SKU**, \`custom.parent_sku\`, single-line text. Shopify has no native parent-product SKU field. The field definition is pinned for product admin editing, with Storefront API access disabled; no theme/display changes.\n- Full-catalog verification: 165 products, 440 variants, **zero duplicate variant SKUs**.\n- The nine previously unmatched blank variants remain unchanged; they were not part of the 14-difference correction.\n- Prices, inventory quantities, barcodes, variant options, product titles, handles, statuses and existing metafields on affected products are unchanged. All unrelated variant SKUs are unchanged.\n\n## Corrected values\n\n| Product | Variant | Previous SKU | Corrected variant SKU | Parent SKU |\n| --- | --- | --- | --- | --- |\n${rows.join('\n')}\n\n## Where to find parent SKUs\n\nOpen one of the product links above. In its product metafields, open **Parent SKU**. Variant SKUs remain in each variant’s regular SKU field. Parent SKU was populated only for these 12 corrected products.\n\n## Audit and rollback\n\nThis folder includes fresh WooCommerce source SKUs, before/after product data, the exact mutation inputs and results, verification results and rollback values. Rollback was not run. Before rollback, re-read each value and restore only if it still equals the written value; do not overwrite later user changes. Existing SKUs and unrelated metadata must be preserved.\n`);
console.log(JSON.stringify(summary,null,2));
