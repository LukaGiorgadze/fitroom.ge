# Fitroom Shopify theme

This repository is the source of truth for Fitroom's custom Shopify theme.
It starts from Shopify Horizon 4.1.4 and intentionally contains none of the
earlier Fitroom-specific Horizon customizations.

## Baseline

- Upstream: `https://github.com/Shopify/horizon.git`
- Baseline commit: `1c479ca2825f0a2066a935720d6512a659fa257f`
- Baseline release notes: Horizon 4.1.4
- Shopify store: `qsuqsb-c6.myshopify.com`

The previous validated migration theme remains unpublished in Shopify as a
fallback. New development must use a separate unpublished or development theme
until it has passed review and regression testing.

## Workflow

1. Create a feature branch from `main`.
2. Develop locally with Shopify CLI and a development theme.
3. Run `shopify theme check` before committing.
4. Open a pull request and keep Theme Check green.
5. Merge reviewed work into `main`.
6. Connect or push `main` only to an unpublished Shopify theme until launch is
   explicitly approved.

Use Shopify's Theme Editor for merchant-editable content and section settings.
Keep Liquid, CSS, JavaScript, schema, locales, and templates in Git. Never
commit Shopify credentials, customer/order data, migration exports, or API
tokens.

## Upstream updates

The `upstream` remote points to Shopify Horizon and has push disabled locally.
Fetch and review upstream changes before merging them:

```sh
git fetch upstream
git log --oneline main..upstream/main
```

Do not merge upstream updates directly into a published theme without testing.

