import "server-only";
import { join } from "node:path";

async function loadModel() {
  const { pipeline, env } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  return pipeline("translation", join(process.cwd(), ".translation-model"), {
    local_files_only: true,
    dtype: "q8",
    device: "cpu",
    session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 },
  });
}

let model: ReturnType<typeof loadModel> | undefined;
const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

const glossary = new Map([
  ["ram ganga naturals", "राम गंगा नैचुरल्स"], ["mamoni", "मामोनी"], ["raktshali rice", "रक्तशाली चावल"],
  ["raktshali", "रक्तशाली"], ["gir cows", "गिर गायें"], ["gir bull", "गिर साँड़"],
  ["wheat", "गेहूँ"], ["natural farming", "प्राकृतिक खेती"], ["subhash palekar", "सुभाष पालेकर"],
]);

// Short crop sentences lack context for the model, especially "grow" and paddy.
const crops = new Map([
  ["rice", "धान"], ["paddy", "धान"], ["raktshali rice", "रक्तशाली धान"],
  ["raktshali", "रक्तशाली धान"], ["wheat", "गेहूँ"],
]);

function farmSentence(text: string) {
  const match = /^we grow (.+?)([.]?)$/.exec(text.toLowerCase());
  if (!match) return;
  const names = match[1].split(" and ").map(name => crops.get(name));
  if (names.every(Boolean)) return "हम " + names.join(" और ") + " उगाते हैं" + (match[2] ? "।" : "");
}

async function sentence(text: string) {
  if (!/[a-z]/i.test(text)) return text;
  const known = glossary.get(text.toLowerCase()) ?? farmSentence(text);
  if (known) return known;
  model ??= loadModel().catch(error => { model = undefined; throw error; });
  const translate = await model;
  const input = text.replace(/\bGir (?=cows?\b)/gi, "").replace(/\bRaktshali (?=rice\b)/gi, "");
  // A single sentence per call avoids padded decoder output from short items in mixed batches.
  const result = await translate(/[.!?]$/.test(input) ? input : input + ".", {
    num_beams: 1, max_new_tokens: Math.min(400, Math.max(32, input.length * 2)),
  });
  const first = result[0];
  if (!first || Array.isArray(first) || !first.translation_text) throw new Error("Empty translation");
  let hi = first.translation_text.trim().replace(/\s+([।,?!])/g, "$1").replace(/\.$/, "।");
  if (!/[.!?]$/.test(text)) hi = hi.replace(/।$/, "");
  if (/\bGir cows?\b/i.test(text)) hi = hi.replace(/गाय/, "गिर गाय");
  if (/\bRaktshali rice\b/i.test(text)) hi = hi.replace(/चावल/, "रक्तशाली चावल");
  if (!/[\u0900-\u097f]/.test(hi) || hi.length > 5 * text.length + 24) throw new Error("Check translation");
  return hi;
}

export async function translateHindi(value: string) {
  const lines: string[] = [];
  for (const line of value.split(/\r?\n/)) {
    const parts: string[] = [];
    for (const { segment } of sentences.segment(line)) {
      let rest = segment.trim();
      while (rest) {
        const space = rest.lastIndexOf(" ", 340);
        const end = rest.length <= 340 ? rest.length : (space > 0 ? space : 340);
        parts.push(await sentence(rest.slice(0, end)));
        rest = rest.slice(end).trimStart();
      }
    }
    lines.push(parts.join(" "));
  }
  return lines.join("\n");
}
