# Prefer project dependencies. Support builds from a local pnpm installation.
if [ -x node_modules/.bin/esbuild ]; then
  builder=node_modules/.bin/esbuild
  export NODE_PATH="$PWD/node_modules"
else
  root="${PNPM_CACHE:-$HOME/dev/braintrust/air/node_modules/.pnpm}"
  export NODE_PATH="$root/three@0.181.2/node_modules"
  builder="$root/esbuild@0.25.12/node_modules/esbuild/bin/esbuild"
fi
