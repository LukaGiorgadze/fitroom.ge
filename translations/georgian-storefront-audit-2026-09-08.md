# Georgian storefront translation audit — 2026-09-08

## Completed

- The development theme (160562380997) was missing its own Georgian template and section-group translations. Restored 50 fields across 13 resources using matching source digests from the published theme, including home, footer/newsletter, cart, product, contact, password, and error pages.
- Updated the development newsletter heading to `შეუერთდით ფიტრუმს` and its button to `გაწევრიანება`, consistent with the current Georgian defaults.
- Registered 470 Georgian title, description, and SEO-description translations across 158 products. All eight mutation batches returned no user errors.
- Localized hardcoded product-status badges, breadcrumb accessibility text, and size-chart units. Kept other locales' existing text and font behavior.
- Enabled the OpenType `case` feature on uppercase styles in every locale; used FiraGO for Georgian uppercase. Included heading presets, navigation, buttons, badges, accordions, editorial sections, and password/gift-card layouts.
- Browser verification on the Georgian development homepage and product page confirmed translated content and FiraGO/`case` on uppercase elements. Normal-case headings retained their existing font. The local preview server later stopped responding, preventing a final refreshed visual check of the last unit/accordion edits.
- Theme Check passed with only three pre-existing RemoteAsset warnings in `sections/fitroom-content-page.liquid`; `git diff --check` passed.

## Remaining scope / limitations

- Shopify Translate & Adapt's Georgian automatic pass completed, but the published theme's system-locale resource still has 1,045 keys without explicit Georgian translations. These include Shopify-hosted checkout/customer-account content and internal/B2B error messages. They are inventoried in `georgian-missing-system-content-2026-09-08.json`; this is not a claim that all appear in this storefront or that they have been translated.
- No theme was published, pushed, or merged. Theme-setting translation restoration targets the development theme, not the separate QA theme. Product translations are store-wide.
- Other pre-existing staged files and concurrent edits were preserved.

## Backups and plans

- `georgian-theme-audit-2026-09-08.json`: development theme content before restoration and original registration plan. The two newsletter values were subsequently refined as noted above.
- `georgian-products-2026-09-08.json`: product source/translation backup and registration plan.
