// Helsinki-NLP/opus-mt-en-hi (Apache-2.0), quantized for Transformers.js by Xenova.
// Only model assets are downloaded. No farm text is sent to the model host.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const revision = "7aad72006a1588a9c3485ed6203aed99eebbc872";
const model = "Xenova/opus-mt-en-hi";
const files = {
  "config.json": "2F7015BBF571018AFD1A365D1ADE99A648BC89EDF3146BE93EC0E23CBFFD6302",
  "generation_config.json": "D5ED4557B625766A952B6840DEB40EC48FB7FB7E3A26014FA5F677E78BED0404",
  "tokenizer_config.json": "AFB1524D71A7F14B031F41BD0E72C994B48A447C95AC565ABA3FDB1F2707EBFE",
  "tokenizer.json": "F493D2D245A353CF9CB3D7F92EF60FD8D65F88EFC91D73A1E22EE0F714A68928",
  "onnx/decoder_model_merged_quantized.onnx": "8BABA43A14B15CA4543D30AB36E7D34F2E516FB9AF7E0B83B77A5E6A6F66D198",
  "onnx/encoder_model_quantized.onnx": "3045CD6EAF06DB96CFF853204D6F0FFEB0C5AF238A4F5A87A19FCAA94F7493C4",
};

async function prepare([name, hash]) {
  const cache = join(".next/cache/translation", model, revision, name);
  const out = join(".translation-model", name);
  const valid = bytes => bytes && createHash("sha256").update(bytes).digest("hex").toUpperCase() === hash;
  let bytes = await readFile(cache).catch(() => null);
  if (!valid(bytes)) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(`https://huggingface.co/${model}/resolve/${revision}/${name}`, {
          signal: AbortSignal.timeout(180000),
        });
        if (!response.ok) throw new Error("Model download failed: " + response.status);
        bytes = Buffer.from(await response.arrayBuffer());
        if (!valid(bytes)) throw new Error("Unexpected model file: " + name);
        break;
      } catch (error) {
        if (attempt === 3) throw error;
      }
    }
    await mkdir(dirname(cache), { recursive: true });
    await writeFile(cache, bytes);
  }
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, bytes);
}

await Promise.all(Object.entries(files).map(prepare));
console.log("Verified English to Hindi model.");
