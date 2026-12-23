# hermesoptimizer.com

The website for the Hermes optimization playbook. The playbook in the parent folder
(`../guide`, `../README.md`, `../templates`, `../assets`) is the only source of content.
`scripts/sync-guide.mjs` turns it into the pages under `content/guide`, which are generated
and not edited by hand.

```bash
nvm use 24
pnpm install
pnpm dev        # http://127.0.0.1:3333/guide
```

`pnpm dev` and `pnpm build` run the sync first. Run `pnpm sync` to refresh content while the
dev server is running. See `NOTICE.md` for where the code came from.
