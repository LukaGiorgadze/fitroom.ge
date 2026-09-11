import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Read-only source collection. Generated snapshots are kept in ignored backups.
const out = path.resolve('backups/redirect-audit-2026-09-09');
const migration = '/Users/luka/projects/fitroom.ge-migration';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const save = (n, data) => fs.writeFileSync(path.join(out, n), JSON.stringify(data, null, 2) + '\n', {mode: 0o600});
if (process.argv.includes('--collect-source')) {
  const sql = `SELECT JSON_OBJECT('id',ID,'type',post_type,'status',post_status,'slug',post_name,'title',post_title,'modified',post_modified_gmt) FROM wp_posts WHERE post_type IN ('product','page','post') AND post_status NOT IN ('auto-draft','trash') ORDER BY ID`;
  const encoded = Buffer.from(sql).toString('base64');
  const stdout = execFileSync('ssh', ['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=10','-i','/Users/luka/.ssh/id_ed25519','root@167.235.24.206',`cd /var/www/html/fitroom && printf %s ${encoded} | base64 -d | wp --allow-root db query --skip-column-names --batch --raw --silent`], {encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024});
  save('woocommerce-current.json',stdout.trim().split('\n').filter(Boolean).map(JSON.parse));
  const dns = {};
  for (const [host,types] of [['fitroom.ge',['A','AAAA','NS','MX','TXT','CAA']],['www.fitroom.ge',['CNAME','A']],['_dmarc.fitroom.ge',['TXT']]]) {
    for(const type of types) dns[host+' '+type]=execFileSync('dig',['+noall','+answer',host,type],{encoding:'utf8',timeout:15000}).trim();
  }
  save('dns-observed-before.json',{capturedAt:new Date().toISOString(),note:'Public records only; not a complete authoritative zone export. DKIM selectors/subdomains not enumerated.',records:dns});
}
const source = read(migration+'/state/private/catalog-source-map.json').products;
const imported = read(migration+'/state/private/shopify-catalog-map.json').products;
const products = read(out+'/products-before.json');
const redirects = read(out+'/redirects-before.json');
const currentWoo = read(out+'/woocommerce-current.json');
const byId = new Map(products.map(p=>[p.id,p]));
const norm = p => decodeURI(p).replace(/\/+$/,'').toLowerCase() || '/';
const byPath = new Map(redirects.map(r=>[norm(r.path),r]));
const matches = [], missing = [], changes = [], unchanged = [];
for (const s of source) {
  const historic = imported[String(s.woo_product_id)];
  const p = byId.get(historic?.shopify_product_id);
  const woo = currentWoo.find(w=>w.type==='product' && w.id===s.woo_product_id);
  const evidence = {wooId:s.woo_product_id,wooStatus:woo?.status,oldHandle:s.woo_handle,shopifyId:historic?.shopify_product_id};
  if (!p) {missing.push(evidence);continue;}
  const kaHandle = p.translations.find(t=>t.key==='handle')?.value || p.handle;
  matches.push({...evidence,currentHandle:p.handle,currentTitle:p.title,status:p.status,onlineStoreUrl:p.onlineStoreUrl,matchMethod:'original Woo ID -> imported Shopify ID -> live Shopify ID'});
  const slugs = new Set([s.woo_handle,woo?.slug].filter(Boolean));
  for(const slug of slugs) for(const prefix of ['/ka/p/','/en/p/','/p/']) {
    const oldPath = prefix+slug;
    const target = prefix==='/ka/p/' ? '/ka/products/'+kaHandle : '/products/'+p.handle;
    const existing = byPath.get(norm(oldPath));
    const entry = {path:existing?.path || oldPath,target,id:existing?.id,previousTarget:existing?.target,wooId:s.woo_product_id,shopifyId:p.id};
    if (p.status!=='ACTIVE') continue;
    if (existing?.target===target) unchanged.push(entry); else changes.push(entry);
  }
}
const knownIds = new Set(Object.values(imported).map(p=>p.shopify_product_id));
const unmapped = products.filter(p=>!knownIds.has(p.id));
const summary = {capturedAt:new Date().toISOString(),sourceProducts:source.length,currentWooProducts:currentWoo.filter(w=>w.type==='product').length,currentShopifyProducts:products.length,exactIdMatches:matches.length,missingOriginalProducts:missing.length,newOrRecreatedProducts:unmapped.length,existingRedirects:redirects.length,proposedExactProductRedirectChanges:changes.length,unchangedExactProductRedirects:unchanged.length,productsWithOnlineStoreUrl:products.filter(p=>p.onlineStoreUrl).length};
save('product-id-matches.json',matches);save('missing-original-products.json',missing);save('new-or-recreated-products.json',unmapped);
save('product-redirect-plan.json',changes);save('summary.json',summary);
console.log(JSON.stringify(summary,null,2));
