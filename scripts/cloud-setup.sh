#!/usr/bin/env bash
# Cloud session setup for claude.ai/code (#22): Node 26 + pnpm, Postgres with the role and databases docker-compose.yml provides, pnpm install.
# Runs twice: as the environment's Setup script (cached in the snapshot) and as a SessionStart hook (.claude/settings.json),
# because the snapshot keeps installed files but not the running Postgres. Installs are skipped when already done. Needs root.
set -euo pipefail

NODE_MAJOR=26
NODE_DIR=/opt/node$NODE_MAJOR

# The cloud image ships Node 20-22 only
if [ ! -x "$NODE_DIR/bin/node" ]; then
  arch=$(uname -m | sed 's/x86_64/x64/; s/aarch64/arm64/')
  base=https://nodejs.org/dist/latest-v$NODE_MAJOR.x
  line=$(curl -fsSL "$base/SHASUMS256.txt" | grep " node-v.*-linux-$arch\.tar\.xz$") || { echo "No Node $NODE_MAJOR build for linux-$arch" >&2; exit 1; }
  file=${line##* }
  tmp=$(mktemp -d)
  curl -fsSLo "$tmp/$file" "$base/$file"
  (cd "$tmp" && echo "$line" | sha256sum -c --quiet -)
  mkdir -p "$NODE_DIR"
  tar -xJf "$tmp/$file" -C "$NODE_DIR" --strip-components=1
  rm -r "$tmp"
fi
export PATH="$NODE_DIR/bin:$PATH"
# Node 25+ no longer bundles corepack; pnpm 10 then switches itself to the packageManager version
[ -x "$NODE_DIR/bin/pnpm" ] || npm install -g --silent pnpm@10
# Bash commands in the Claude session see this PATH too
[ -z "${CLAUDE_ENV_FILE:-}" ] || echo "export PATH=\"$NODE_DIR/bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"

# Postgres 16 is preinstalled but not running
# shortcut: Docker and CI run Postgres 18, so 17/18-only SQL fails here; install 18 from apt.postgresql.org (add it to the allowed domains) once a migration needs it
pg_isready -q || service postgresql start
# Superuser like the Docker role, so tests can create their per-worktree databases
(cd / && runuser -u postgres -- psql -v ON_ERROR_STOP=1 -q) <<'SQL'
SELECT 'CREATE ROLE stagepoi LOGIN SUPERUSER PASSWORD ''stagepoi''' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'stagepoi')\gexec
SELECT 'CREATE DATABASE stagepoi OWNER stagepoi' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stagepoi')\gexec
SELECT 'CREATE DATABASE stagepoi_test OWNER stagepoi' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stagepoi_test')\gexec
SQL

# The setup script may run before the repo is cloned; the hook always runs inside it
cd "${CLAUDE_PROJECT_DIR:-.}"
[ ! -f pnpm-lock.yaml ] || pnpm install --frozen-lockfile --prefer-offline
