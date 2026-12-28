#!/bin/bash
set -euo pipefail
sed -i '/const nextConfig: NextConfig = {/a\  output: "standalone",' next.config.ts
npm ci --no-audit --no-fund
CLERK_SECRET_KEY=sk_test_ci-placeholder npm run build
npm run scan:client
target="$RUNNER_TEMP/release"
mv .next/standalone "$target"
cp -r node_modules/nodemailer "$target/node_modules/"
cp -r public "$target/public"
cp -r .next/static "$target/.next/static"
cp "$(command -v node)" "$target/node"
node_modules/.bin/esbuild src/server/translate-hindi.ts --bundle --platform=node --external:@huggingface/transformers --conditions=react-server --format=cjs --outfile="$target/translation.cjs"
cd "$target"
test -s .translation-model/onnx/encoder_model_quantized.onnx
test -s server.js
test ! -e .env.local
./node -e 'require("sharp");require("nodemailer")'
./node --conditions=react-server -e 'require("./translation.cjs").translateHindi("The grain is ready for harvest.").then(s=>{if (!/[\u0900-\u097f]/.test(s))process.exit(1);console.log("Hindi inference passed")})'
mv translation.cjs "$RUNNER_TEMP/translation-tested.cjs"
echo "$GITHUB_SHA" > public/oracle-revision.txt
tar --exclude='.next/cache' -czf "$RUNNER_TEMP/release.tgz" .
