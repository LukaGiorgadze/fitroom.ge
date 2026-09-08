import fs from 'node:fs';

const plan = JSON.parse(fs.readFileSync('translations/shopify-product-cleanup-plan.json', 'utf8'));
const seoSnapshot = process.argv.slice(2).flatMap(
  (file) => JSON.parse(fs.readFileSync(file, 'utf8')).products.nodes,
);

fs.writeFileSync(
  'translations/shopify-product-seo-before-cleanup.json',
  `${JSON.stringify(seoSnapshot, null, 2)}\n`,
);

const plainDescription = (html) => html
  .replace(/<\/p>\s*<p>/gi, '. ')
  .replace(/<[^>]+>/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const operationDir = '/tmp/fitroom-product-seo-cleanup-operations';
fs.rmSync(operationDir, { recursive: true, force: true });
fs.mkdirSync(operationDir, { recursive: true });

for (let start = 0, batch = 1; start < plan.length; start += 30, batch += 1) {
  const slice = plan.slice(start, start + 30);
  const fields = slice.map((row, index) => {
    const description = plainDescription(row.newDescriptionHtml);
    return `p${index}: productUpdate(product: {id: ${JSON.stringify(row.id)}, seo: {title: ${JSON.stringify(row.newTitle)}, description: ${JSON.stringify(description)}}}) { userErrors { field message } product { id seo { title description } } }`;
  });
  fs.writeFileSync(
    `${operationDir}/batch-${String(batch).padStart(3, '0')}.graphql`,
    `mutation ProductSeoCleanupBatch {\n  ${fields.join('\n  ')}\n}\n`,
  );
}

console.log(JSON.stringify({ products: plan.length, batches: Math.ceil(plan.length / 30) }, null, 2));
