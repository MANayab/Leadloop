# Development

## Local development server

On supported environments, start the development server with:

```bash
pnpm dev
```

### Android / Termux compatibility

On Android devices running Termux, if the default Next.js development bundler does not start successfully, run the Webpack development server explicitly:

```bash
pnpm exec next dev --webpack
```

This command was verified by the project maintainer on Next.js 16.5.0 in Termux: the server started and `GET /` returned HTTP 200.

The Webpack flag is a command-line workaround only. It does not change the project's package scripts, Next.js configuration, or production build configuration. Do not add a script or change build configuration solely to enable this workaround.

A generated `AGENTS.md` observed during the Termux run was local working-tree output and is not part of this repository change.
