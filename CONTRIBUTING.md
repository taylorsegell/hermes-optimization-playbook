# Contributing

Corrections and additions are welcome. This guide is only useful if it is accurate, so every change is held to the same standard as the rest of it.

## What makes a good change

- **It is tied to a source.** A fix should link to the official Hermes docs or to upstream code. A token or cost number should come from a measurement on a real install, and the change should say which Hermes version it was measured on.
- **It matches the pinned release.** The guide is pinned to one Hermes release. If something changed in a newer version, please open an issue and say which version, so the whole guide can move forward together.
- **It is short.** The guide favors the few changes that move the needle over a complete list of options.

## Reporting a problem

Open an issue and include the chapter, what the guide says, what you saw instead and your Hermes version. Please remove API keys, tokens and user IDs from any config or log you paste.

## Making a change

1. Fork the repo and create a branch.
2. Edit the Markdown in `guide/`, `templates/` or `skills/`. The site in `site/` is generated from those files, so please leave `site/content/` alone.
3. Run the checks below.
4. Open a pull request that says what changed and where the information came from.

## Checks

CI runs these on every pull request, and you can run the first two locally.

```bash
python .github/scripts/check_anchors.py
```

```bash
yamllint -c .github/yamllint.yml templates/ .github/
```

CI also runs the drift guard (`scripts/drift_guard.py`), which checks the guide against the pinned Hermes release. It needs a checkout of Hermes itself, so the easiest way to run it is to open the pull request.

To preview the site, run `pnpm install` and then `pnpm dev` inside `site/`. It needs Node 24.

## License

By contributing, you agree that your contribution is released under the [MIT License](./LICENSE).
