# Fitroom SEO implementation and remaining work

Audit date: 2026-09-12. Branch: `codex/shopify-seo`.

## Implemented in the theme

- Infinite-scroll collection/search grids now include ordinary pagination links in the server-rendered HTML. The links update after another page loads. This also provides navigation when JavaScript is unavailable.
- Missing meta descriptions fall back to the current product, collection, article, or page content. Homepage fallback uses the shop description. Explicit SEO descriptions retain priority. Empty content does not receive invented marketing copy; generated descriptions are plain text and limited to 160 characters.
- Page titles, tags, shop names and canonical/social URLs are escaped. Social images use HTTPS and include authored image alternative text. Social product prices use a numeric value rather than a locale-formatted currency string.
- Organization structured data uses HTTPS schema vocabulary, a stable identifier and the storefront origin. It no longer changes the organization's URL to the current content page.
- Product breadcrumb structured data uses the current storefront origin, keeping localized paths on the current domain.
- Removed the hidden brand H1 from the header. The configured homepage hero remains the single H1.

## Existing SEO foundations retained

Shopify canonical URLs, including self-canonical pagination; Shopify-generated language/market alternates; native product and article structured data; product breadcrumbs; collection headings/descriptions; direct product links; responsive image delivery and existing lazy loading. No extra Product schema, fabricated reviews, manually generated hreflang, custom sitemap, or blanket filter/page noindex rules were added.

## Live evidence before deployment

| Sample | Observation | Action |
| --- | --- | --- |
| `/` | Two H1 elements in raw HTML | Header duplicate removed in this branch |
| `/collections/all?page=2` | One H1, self-canonical page 2, zero pagination anchors, no meta description | Crawlable pagination added; collection copy still needs authoring |
| `/products/seamless-set-black-mesh` | One H1 and correct canonical; description is only “Material: Nylon / Spandex. Feel: Seamless” | Write a useful product-specific SEO description and fuller product copy |
| `/robots.txt` and `/sitemap.xml` | Both accessible; sitemap includes products, collections, pages and localized sitemap entries | Submit the sitemap and inspect indexing in webmaster accounts |
| Homepage alternates | Georgian/English locale URLs and many country alternates emitted by Shopify | Review actual Markets targets; validate reciprocal alternates and canonicals before changing settings |

The sampled collection HTML had four images with blank alt attributes; the product sample had none. Blank alt text can be correct for decorative images. Review the actual images before replacing it. This was a sample audit, not a complete catalog crawl or a check of private analytics accounts.

## Remaining on-site work in Shopify Admin

1. **Priority 1 — keyword and content mapping.** Research Georgian and English searches separately. Assign each commercial intent to a suitable collection or product. Start with leggings, sports bras, matching workout sets and jumpsuits. These are category candidates from the store, not verified search-volume findings.
2. **Priority 1 — search listings and copy.** Write distinct titles and descriptions for the homepage, key collections, products and information pages in both languages. Use roughly 60 characters for titles and 160 for descriptions as editorial targets, not ranking guarantees. Improve the sampled material-only product description. Write collection introductions so the theme has meaningful content to display and use as fallback.
3. **Priority 1 — migration integrity.** Use the existing legacy-redirect audit scripts and Search Console data to check old WooCommerce URLs. Redirect each retired URL to the closest relevant replacement. Avoid redirect chains and unrelated homepage redirects. Preserve established handles unless there is a concrete reason to change them, and add redirects for any changed handles.
4. **Priority 1 — Markets and localization.** Confirm intended countries, primary domain, default language, published translations and translated search listings. Inspect Georgian and English products/collections for reciprocal hreflang and appropriate canonicals. The large alternate list alone does not prove an error.
5. **Priority 2 — product usefulness.** Add accurate materials, fit, sizing, care, availability, shipping and returns information. Describe image details with factual alt text where useful. Keep decorative images empty. Do not invent certifications, performance claims, review counts, GTINs or shipping promises.
6. **Priority 2 — internal links and content.** Link collection introductions and useful sizing/care/workout guides to relevant products and categories. Use descriptive anchor text. Keep About, Contact, delivery and returns pages easy to find. Publish only content that answers actual customer questions.
7. **Priority 2 — performance.** Measure mobile home, collection and product URLs in PageSpeed Insights and Search Console. Optimize the measured LCP image, app scripts, fonts or layout shifts as indicated. No Core Web Vitals score or performance improvement is claimed from this change.

## Work beyond on-site SEO

- **Search measurement:** verify the domain in Google Search Console and Bing Webmaster Tools; submit `https://fitroom.ge/sitemap.xml`; inspect representative Georgian and English URLs. Track indexing, clicks, impressions, CTR and organic purchases by landing page and locale.
- **Analytics:** confirm GA4 ecommerce events and the Shopify integration are working without duplicate purchase tracking. Account setup was not inspected in this audit.
- **Shopping discovery:** assess Google Merchant Center/free-listing eligibility for the actual target countries and business. If eligible, sync through Shopify's Google & YouTube channel and resolve feed, shipping and returns discrepancies.
- **Authority:** earn relevant mentions and links through fitness communities, gyms, trainers, suppliers and useful editorial content. Do not buy ranking links or create bulk directory spam.
- **Local discovery:** if the business meets eligibility rules for a customer-facing location or service area, maintain a Google Business Profile with accurate details and genuine customer reviews. Eligibility was not established here.
- **Ongoing review:** review indexing and organic conversions monthly; maintain redirects, refresh useful content, and investigate regressions. No paid service, advertising campaign or recurring automation was created.

## Validation and release

- `git diff --check` and JavaScript syntax validation.
- Shopify Theme Check: zero errors, ten existing warnings, unchanged from the baseline.
- `scripts/test-seo.mjs`: Liquid rendering fixtures cover custom/fallback/empty/long descriptions, HTML escaping, numeric prices, social images, page/tag titles, organization URLs, the configured homepage heading and ordinary pagination anchors. Run with `node scripts/test-seo.mjs /absolute/path/to/liquid.browser.mjs`; LiquidJS 10.29.0 was used from a temporary directory. Shopify-specific image/translation filters are stubbed, so this does not substitute for a Shopify preview.
- Before release: test the branch on a development or unpublished theme on desktop/mobile. Check infinite scroll, numbered links, page 2 direct navigation, sorting/filtering, browser back, search, product variants, gallery, menus, cart and localized pages. Validate rendered structured data with Google's Rich Results Test.
- This branch has not been deployed, published or merged. Browser interaction and Shopify-hosted rendering of the changed theme remain unverified.

## References

- [Shopify SEO help](https://help.shopify.com/en/manual/promoting-marketing/seo)
- [Shopify SEO guide](https://www.shopify.com/blog/shopify-seo)
- [Shopify SEO checklist](https://www.shopify.com/blog/seo-checklist-online-store)
- [Shopify theme SEO metadata](https://shopify.dev/docs/storefronts/themes/seo/metadata)
- [Shopify site structure](https://help.shopify.com/en/manual/promoting-marketing/seo/optimize-site)
- [Shopify robots guidance](https://help.shopify.com/en/manual/promoting-marketing/seo/editing-robots-txt)
- [Google infinite-scroll crawlability](https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading)
