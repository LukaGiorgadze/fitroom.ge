# Fitroom Shopify Theme

This is a customized Shopify Horizon theme. Uploaded/GitHub-connected themes must be updated manually; changing `theme_version` alone is not an upgrade.

## Git remotes

- `origin`: `git@github.com:LukaGiorgadze/fitroom.ge.git` — Fitroom repository.
- `upstream`: `git@github.com:Shopify/horizon.git` — official Horizon source, fetch only. Never push to it.

## Horizon updates

1. Start with a clean `main`, then `git fetch upstream`.
2. Create `codex/horizon-X.Y.Z` from `main`.
3. Review upstream release notes and diff, then merge with `git merge --no-ff upstream/main`.
4. Resolve conflicts manually and preserve Fitroom customizations and `config/settings_data.json`.
5. Run `git diff --check` and `shopify theme check`.
6. Test desktop/mobile: header and menus, home, collections, product/variants/gallery, Quick View, cart, search, localization, forms, and footer.
7. Push the branch and an unpublished Shopify QA theme. Never publish or merge into `main` without explicit approval.
