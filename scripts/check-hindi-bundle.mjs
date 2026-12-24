import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

// Check the actual serverless file sets. Importing from the full local
// node_modules tree can hide missing dependencies in deployed functions.
const required = [
  ".translation-model/config.json",
  ".translation-model/generation_config.json",
  ".translation-model/tokenizer.json",
  ".translation-model/tokenizer_config.json",
  ".translation-model/onnx/encoder_model_quantized.onnx",
  ".translation-model/onnx/decoder_model_merged_quantized.onnx",
  "node_modules/onnxruntime-node/package.json",
  "node_modules/onnxruntime-node/dist/index.js",
  "node_modules/onnxruntime-node/dist/binding.js",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/onnxruntime_binding.node",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
  "node_modules/onnxruntime-common/package.json",
  "node_modules/onnxruntime-common/dist/cjs/package.json",
  "node_modules/onnxruntime-common/dist/cjs/index.js",
  "node_modules/onnxruntime-common/dist/esm/index.js",
];

for (const route of ["[area]", "hindi"]) {
  const trace = `.next/server/app/admin/${route}/page.js.nft.json`;
  const { files } = JSON.parse(await readFile(trace, "utf8"));
  const bundled = new Set(files.map(file => resolve(dirname(trace), file)));
  const missing = required.filter(file => !bundled.has(resolve(file)));
  if (missing.length) throw new Error(`Incomplete Hindi runtime for /admin/${route}: ${missing.join(", ")}`);
}
console.log("Verified Hindi model and ONNX runtime in both admin bundles.");
