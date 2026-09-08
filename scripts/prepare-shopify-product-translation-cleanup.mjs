import fs from 'node:fs';

const files = process.argv.slice(2);
if (!files.length) throw new Error('Pass translatableResources JSON files.');

const resources = files.flatMap((file) => JSON.parse(fs.readFileSync(file, 'utf8')).translatableResources.nodes);
fs.writeFileSync(
  'translations/shopify-product-georgian-translations-before-removal.json',
  `${JSON.stringify(resources, null, 2)}\n`,
);

const operationDir = '/tmp/fitroom-product-translation-cleanup-operations';
fs.rmSync(operationDir, { recursive: true, force: true });
fs.mkdirSync(operationDir, { recursive: true });

for (let start = 0, batch = 1; start < resources.length; start += 30, batch += 1) {
  const slice = resources.slice(start, start + 30);
  const fields = slice.map((resource, index) =>
    `r${index}: translationsRemove(resourceId: ${JSON.stringify(resource.resourceId)}, translationKeys: ["title", "body_html", "meta_title", "meta_description"], locales: ["ka"]) { userErrors { field message } }`,
  );
  fs.writeFileSync(
    `${operationDir}/batch-${String(batch).padStart(3, '0')}.graphql`,
    `mutation ProductTranslationCleanupBatch {\n  ${fields.join('\n  ')}\n}\n`,
  );
}

console.log(JSON.stringify({ products: resources.length, batches: Math.ceil(resources.length / 30) }, null, 2));
