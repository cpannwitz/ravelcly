# pnpm monorepo from the start

The repo is a pnpm workspaces monorepo on Node 26 LTS from day one, because a backend, an MCP server and later a frontend will share the database and domain code. Turborepo or Nx are added only when builds get slow. Bun was considered but rejected for now: open Bun bugs break the OpenTelemetry tracing that Langfuse relies on, and Playwright support is new.
