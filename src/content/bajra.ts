import type { Photo } from "@/server/farm-content";

const captions = [
  ["A close look at the grey and golden grains of bajra.", "साबुत बाजरे के स्लेटी और सुनहरे दाने।"],
  ["Whole pearl millet in a steel bowl.", "स्टील के बर्तन में साबुत बाजरा।"],
  ["The rounded tips of the bajra grains.", "बाजरे के गोल सिरे पास से देखें।"],
  ["Bajra from the same batch, seen from above.", "इसी बाजरे की ऊपर से ली गई तस्वीर।"],
];

export function bajraPhotos(hi = false): Photo[] {
  return captions.map((caption, i) => ({ slot: "bajra-" + (i + 1), description: caption[hi ? 1 : 0] }));
}
