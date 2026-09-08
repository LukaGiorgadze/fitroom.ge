import fs from 'node:fs';

const inputFiles = process.argv.slice(2);
if (!inputFiles.length) throw new Error('Pass Shopify product JSON files.');

const products = inputFiles.flatMap((file) => JSON.parse(fs.readFileSync(file, 'utf8')).products.nodes);

const descriptorPhrases = [
  'Black & White', 'Black & Red', 'Light Grey', 'Dark Grey', 'Baby Pink', 'Barbie Pink',
  'Light Pink', 'Rose Pink', 'Baby Blue', 'Light Blue', 'Royal Blue', 'Blue Sky', 'Dark Blue',
  'Dark Navy', 'Grass Green', 'Dark Green', 'Neon Green', 'Light Khaki', 'Dark Khaki',
  'Dark Brown', 'Deep Purple', 'Dark Purple', 'Aqua Blue', 'Baby Beige', 'Rose Neon',
  'Colorful Leopard', 'Dark Leopard', 'Grey Leopard', 'Pink Leopard', 'White Leopard',
  'Green Leopard', 'Purple Leopard', 'Beige Leopard', 'Light Grey Leopard', 'Dark Grey Leopard',
  'Black Leopard', 'Brown Leopard', 'Electric Galaxy',
  'Black', 'White', 'Grey', 'Gray', 'Navy', 'Blue', 'Green', 'Khaki', 'Olive', 'Brown',
  'Cocoa', 'Coffee', 'Beige', 'Ivory', 'Sand', 'Pink', 'Rose', 'Red', 'Coral', 'Orange',
  'Yellow', 'Lemon', 'Purple', 'Burgundy', 'Peach', 'Mint', 'Pistachio', 'Aqua',
  'Aquamarine', 'Watermelon', 'Emerald', 'Saphir', 'Peacock', 'Barbie', 'Neon', 'Dark',
  'Leopard', 'Marble', 'Butterfly', 'Military', 'Panther', 'Flower', 'Galaxy', 'Cosmos',
  'Mesh', 'Solid',
].sort((a, b) => b.length - a.length);

const categoryRules = [
  [/push[- ]?up\s+short\s+set/i, 'Push-up Short Set'],
  [/classic\s+short\s+set/i, 'Classic Short Set'],
  [/classic\s+leggings\s+set/i, 'Classic Leggings Set'],
  [/push[- ]?up\s+set/i, 'Push-up Set'],
  [/flared\s+set/i, 'Flared Set'],
  [/classic\s+set/i, 'Classic Set'],
  [/seamless\s+set/i, 'Seamless Set'],
  [/push[- ]?up\s+crossover\s+leggings/i, 'Push-up Crossover Leggings'],
  [/invisible\s+push[- ]?up\s+leggings/i, 'Push-up Leggings'],
  [/flared\s+push[- ]?up\s+leggings|push[- ]?up\s+flared\s+leggings/i, 'Push-up Flared Leggings'],
  [/push[- ]?up\s+(?:leggings|ლეგინსი|ელასტიკი)/i, 'Push-up Leggings'],
  [/classic\s+leggings/i, 'Classic Leggings'],
  [/seamless\s+leggings/i, 'Seamless Leggings'],
  [/flared\s+leggings/i, 'Flared Leggings'],
  [/\b(?:leggings|ლეგინსი|ელასტიკი)\b/i, 'Leggings'],
  [/push[- ]?up\s+bike\s+shorts/i, 'Push-up Bike Shorts'],
  [/invisible\s+push[- ]?up\s+shorts/i, 'Push-up Shorts'],
  [/push[- ]?up\s+(?:shorts|შორტი)/i, 'Push-up Shorts'],
  [/skirt\s+shorts/i, 'Skirt Shorts'],
  [/\b(?:shorts|შორტი)\b/i, 'Shorts'],
  [/push[- ]?up\s+short\s+set/i, 'Push-up Short Set'],
  [/classic\s+short\s+set/i, 'Classic Short Set'],
  [/classic\s+leggings\s+set/i, 'Classic Leggings Set'],
  [/push[- ]?up\s+set/i, 'Push-up Set'],
  [/flared\s+set/i, 'Flared Set'],
  [/classic\s+set/i, 'Classic Set'],
  [/seamless\s+set/i, 'Seamless Set'],
  [/\bset\b|ორეული|კომპლექტი|სამეული/i, 'Workout Set'],
  [/flared\s+(?:all\s+in\s+one|jumpsuit)/i, 'Flared Jumpsuit'],
  [/short\s+jumpsuit/i, 'Short Jumpsuit'],
  [/push[- ]?up\s+(?:all\s+in\s+one|jumpsuit|კომბინიზონი)/i, 'Push-up Jumpsuit'],
  [/\b(?:all\s+in\s+one|jumpsuit|კომბინიზონი)\b/i, 'Jumpsuit'],
  [/tennis\s+dress/i, 'Tennis Dress'],
  [/\bdress\b/i, 'Dress'],
  [/\bskirt\b/i, 'Skirt'],
  [/sports\s+bra\s*&\s*long\s+sleeve\s+top/i, 'Sports Bra & Long Sleeve Top'],
  [/sports\s+bra/i, 'Sports Bra'],
  [/sports\s+top/i, 'Sports Top'],
  [/long\s+sleeve(?:\s+zip)?\s+(?:crop\s+)?top|crop\s+long\s+sleeve\s+top|გრძელმკლავიანი\s+ზედა/i, 'Long Sleeve Crop Top'],
  [/crop\s+top|მოკლე\s+მაისური/i, 'Crop Top'],
  [/\btop\b|ტოპი|ზედა/i, 'Top'],
  [/oversized\s+t-?shirt/i, 'Oversized T-Shirt'],
  [/t-?shirt/i, 'T-Shirt'],
  [/short\s+sleeve\s+jacket/i, 'Short Sleeve Jacket'],
  [/fleece\s+jacket/i, 'Fleece Jacket'],
  [/classic\s+jacket/i, 'Classic Jacket'],
  [/zip\s+hoodie/i, 'Zip Hoodie'],
  [/zip\s+jacket|ziper\s+jacket|zip\s+/i, 'Zip Jacket'],
  [/pullover/i, 'Pullover'],
  [/joggers/i, 'Joggers'],
  [/gym\s+bag|სავარჯიშო\s+ჩანთა/i, 'Gym Bag'],
  [/gym\s+gloves/i, 'Gym Gloves'],
  [/headband/i, 'Headband'],
  [/sock/i, 'Socks'],
  [/pilates\s+stick|სავარჯიშო\s+აქსესუარი/i, 'Pilates Stick'],
  [/რეზინის\s+ესპანდერი/i, 'Resistance Band'],
  [/სპორტული\s+უნაკერო\s+საცვალი/i, 'Seamless Sports Underwear'],
  [/flared\s+pants/i, 'Flared Pants'],
  [/\bpants\b|შარვალი/i, 'Pants'],
];

function titleFor(product) {
  const source = product.title.replace(/[\u00a0()]/g, ' ').replace(/\bWhte\b/gi, 'White').replace(/\s+/g, ' ').trim();
  const category = categoryRules.find(([re]) => re.test(source))?.[1]
    ?? product.collections.nodes.map((x) => x.title).find((x) => !/^(New Arrivals|Best Sellers|Trending Now|Clearance & Sale)$/.test(x))
    ?? source;
  const found = [];
  const occupied = [];
  for (const phrase of descriptorPhrases) {
    const re = new RegExp(`(^|[^A-Za-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z])`, 'i');
    const match = re.exec(source);
    if (!match) continue;
    const start = match.index + match[1].length;
    const end = start + phrase.length;
    if (occupied.some(([a, b]) => start < b && end > a)) continue;
    occupied.push([start, end]);
    found.push({ start, phrase: phrase === 'Gray' ? 'Grey' : phrase });
  }
  const descriptors = found.sort((a, b) => a.start - b.start).map((x) => x.phrase)
    .filter((x, i, all) => !all.slice(0, i).some((y) => y.toLowerCase() === x.toLowerCase()));
  return [category, ...descriptors].join(' ').replace(/\s+/g, ' ').trim();
}

function descriptionFor(html) {
  const text = (html || '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\r/g, '\n')
    .replace(/[•·]/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim();
  const materialNames = ['Nylon', 'Spandex', 'Polyester', 'Cotton', 'Elastane', 'Polyamide', 'Viscose', 'Acrylic', 'Wool', 'Lycra'];
  const found = [];
  for (const name of materialNames) {
    const percentage = new RegExp(`(\\d{1,3})\\s*%?\\s*${name}`, 'i').exec(text);
    if (percentage) found.push(`${percentage[1]}% ${name}`);
    else if (new RegExp(`\\b${name}\\b`, 'i').test(text)) found.push(name);
  }
  const unique = [...new Set(found)];
  const lines = [];
  if (unique.length) lines.push(`Material: ${unique.join(' / ')}`);
  const feel = [];
  if (/soft|რბილ/i.test(text)) feel.push('Soft');
  if (/seamless|უნაკერ/i.test(text)) feel.push('Seamless');
  if (/stretch|elastic|ელასტიკურ|დრეკად/i.test(text)) feel.push('Stretchy');
  if (/breathable|სუნთქვად/i.test(text)) feel.push('Breathable');
  if (/firm|მკვრივ/i.test(text)) feel.push('Firm');
  if (/thick|სქელ/i.test(text)) feel.push('Thick');
  if (/thin|lightweight|თხელ/i.test(text)) feel.push('Lightweight');
  if (feel.length) lines.push(`Feel: ${[...new Set(feel)].join(', ')}`);
  return lines.map((line) => `<p>${line}</p>`).join('');
}

const rows = products.map((product) => ({
  id: product.id,
  oldTitle: product.title,
  newTitle: titleFor(product),
  oldDescriptionHtml: product.descriptionHtml || '',
  newDescriptionHtml: descriptionFor(product.descriptionHtml),
  collections: product.collections.nodes.map((x) => x.title).join(' | '),
}));

fs.writeFileSync('translations/shopify-products-before-cleanup.json', `${JSON.stringify(products, null, 2)}\n`);
fs.writeFileSync('translations/shopify-product-cleanup-plan.json', `${JSON.stringify(rows, null, 2)}\n`);

const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const csv = [['Product ID', 'Collections', 'Old title', 'New title', 'Old description HTML', 'New description HTML'],
  ...rows.map((row) => [row.id, row.collections, row.oldTitle, row.newTitle, row.oldDescriptionHtml, row.newDescriptionHtml])]
  .map((row) => row.map(quote).join(',')).join('\n');
fs.writeFileSync('translations/shopify-product-cleanup-plan.csv', `${csv}\n`);

const changes = rows.filter((row) => row.oldTitle !== row.newTitle || row.oldDescriptionHtml !== row.newDescriptionHtml);
const operationDir = '/tmp/fitroom-product-cleanup-operations';
fs.rmSync(operationDir, { recursive: true, force: true });
fs.mkdirSync(operationDir, { recursive: true });
for (let start = 0, batch = 1; start < rows.length; start += 15, batch += 1) {
  const slice = rows.slice(start, start + 15);
  const fields = slice.flatMap((row, index) => [
    `p${index}: productUpdate(product: {id: ${JSON.stringify(row.id)}, title: ${JSON.stringify(row.newTitle)}, descriptionHtml: ${JSON.stringify(row.newDescriptionHtml)}}) { userErrors { field message } product { id title descriptionHtml } }`,
    `t${index}: translationsRemove(resourceId: ${JSON.stringify(row.id)}, translationKeys: ["title"], locales: ["ka"]) { userErrors { field message } }`,
  ]);
  fs.writeFileSync(`${operationDir}/batch-${String(batch).padStart(3, '0')}.graphql`, `mutation ProductCleanupBatch {\n  ${fields.join('\n  ')}\n}\n`);
}
console.log(JSON.stringify({ products: rows.length, changes: changes.length, emptyDescriptions: rows.filter((r) => !r.newDescriptionHtml).length }, null, 2));
