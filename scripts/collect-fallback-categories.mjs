import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const sql=`SELECT JSON_OBJECT('wooId',p.ID,'title',p.post_title,'slug',p.post_name,'status',p.post_status,'primaryCategoryId',(SELECT pm.meta_value FROM wp_postmeta pm WHERE pm.post_id=p.ID AND pm.meta_key='_yoast_wpseo_primary_product_cat' LIMIT 1),'categories',COALESCE((SELECT JSON_ARRAYAGG(JSON_OBJECT('id',t.term_id,'name',t.name,'slug',t.slug)) FROM wp_term_relationships r JOIN wp_term_taxonomy tt ON r.term_taxonomy_id=tt.term_taxonomy_id JOIN wp_terms t ON tt.term_id=t.term_id WHERE r.object_id=p.ID AND tt.taxonomy='product_cat'),JSON_ARRAY()),'oldSlugs',COALESCE((SELECT JSON_ARRAYAGG(pm.meta_value) FROM wp_postmeta pm WHERE pm.post_id=p.ID AND pm.meta_key='_wp_old_slug'),JSON_ARRAY())) FROM wp_posts p WHERE p.post_type='product' AND p.post_status='publish' ORDER BY p.ID`;
const encoded=Buffer.from(sql).toString('base64');
const raw=execFileSync('ssh',['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=10','-i','/Users/luka/.ssh/id_ed25519','root@167.235.24.206',`cd /var/www/html/fitroom && printf %s ${encoded} | base64 -d | wp --allow-root db query --skip-column-names --batch --raw --silent`],{encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024});
const rows=raw.trim().split('\n').filter(Boolean).map(JSON.parse);
fs.writeFileSync('backups/collection-fallback-2026-09-09/woocommerce-categories.json',JSON.stringify(rows,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({publishedProducts:rows.length}));
