// Run with: node scripts/test-seo.mjs /absolute/path/to/liquid.browser.mjs
// The external renderer is deliberately kept out of Shopify theme assets.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { Liquid } = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : 'liquidjs');
const liquid = new Liquid();
liquid.registerFilter('image_url', () => '//cdn.shopify.com/image.jpg');
liquid.registerFilter('json', JSON.stringify);
liquid.registerFilter('t', (value) => value);
liquid.registerFilter('inline_asset_content', () => '<svg></svg>');
const read = async (path) => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8'))
  .replace(/{%-?\s*doc\s*-?%}[\s\S]*?{%-?\s*enddoc\s*-?%}/g, '');
const source = await read('snippets/meta-tags.liquid');
const base = {
  page_title: 'Leggings <&>', current_page: 1,
  canonical_url: 'https://fitroom.ge/ka-ge/products/leggings',
  request: { page_type: 'product', origin: 'https://fitroom.ge' },
  product: { description: '<p>Soft leggings.</p><p>For training.</p>', selected_or_first_available_variant: { price: 12900 } },
  shop: { name: 'Fitroom "&"', description: 'Store description' },
  settings: {}, cart: { currency: { iso_code: 'GEL' } },
};
const meta = (html, name) => html.match(new RegExp(`(?:name|property)="${name}"\\s+content="([^"]*)"`))?.[1]?.replaceAll('&#34;', '&quot;');
const render = (overrides = {}) => liquid.parseAndRender(source, { ...base, ...overrides });
let html = await render();
assert.equal(meta(html, 'description'), 'Soft leggings. For training.');
assert.equal(meta(html, 'og:price:amount'), '129');
assert.match(html, /Leggings &lt;&amp;&gt;/);
assert.equal(meta(html, 'og:site_name'), 'Fitroom &quot;&amp;&quot;');
assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
assert.match(html, /https:\/\/fitroom.ge\/ka-ge\/products\/leggings/);
html = await render({ page_description: 'A custom "description" & details' });
assert.equal(meta(html, 'description'), 'A custom &quot;description&quot; &amp; details');
for (const [type, object, value] of [
  ['collection', 'collection', { description: '<p>Collection details</p>' }],
  ['article', 'article', { excerpt_or_content: '<p>Article details</p>' }],
  ['page', 'page', { content: '<p>Page details</p>' }],
]) {
  html = await render({ request: { ...base.request, page_type: type }, [object]: value });
  assert.ok(meta(html, 'description')?.endsWith('details'));
}
html = await render({ product: { description: '' } });
assert.equal(meta(html, 'description'), undefined);
html = await render({ product: { description: 'a'.repeat(250) } });
assert.equal(meta(html, 'description').length, 160);
html = await render({ current_page: 2, current_tags: ['A & B'], page_image: { width: 800, height: 800, alt: 'Black "leggings"' } });
assert.match(html, /Page 2/);
assert.match(html, /A &amp; B/);
assert.equal(meta(html, 'og:image'), 'https://cdn.shopify.com/image.jpg');
assert.equal(meta(html, 'og:image:alt'), 'Black &quot;leggings&quot;');
const header = await read('sections/header.liquid');
const schema = header.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
const organization = JSON.parse(await liquid.parseAndRender(schema, { ...base, page: { url: '/pages/contact' } }));
assert.equal(organization.url, 'https://fitroom.ge');
assert.equal(organization['@id'], 'https://fitroom.ge/#organization');
assert.equal(organization['@context'], 'https://schema.org');
assert.doesNotMatch(header, /<h1/);
assert.equal(((await read('templates/index.json')).match(/<h1>/g) || []).length, 1);
const pagination = (await read('snippets/pagination-controls.liquid')).replace(/{%\s*stylesheet\s*%}[\s\S]*?{%\s*endstylesheet\s*%}/g, '');
html = await liquid.parseAndRender(pagination, { paginate: { pages: 3, current_page: 2,
 previous: { url: '/collections/all?page=1' }, next: { url: '/collections/all?page=3' },
 parts: [{ title: '1', is_link: true, url: '/collections/all?page=1' }, { title: '2', is_link: false }, { title: '3', is_link: true, url: '/collections/all?page=3' }] } });
assert.match(html, /href="\/collections\/all\?page=1"/);
assert.match(html, /href="\/collections\/all\?page=3"/);
console.log('SEO rendering checks passed: metadata, escaping, fallbacks, schema, headings, pagination.');
