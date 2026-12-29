/**
 * Public crops. A crop is something grown at the farm. It is not a product.
 * `productSlug` stays null until the farm decides to offer that crop for sale.
 * A null field is unknown. The page shows an honest gap instead of a guess.
 */
export type CropStatus =
  | "currently_growing"
  | "seasonal_harvest"
  | "coming_soon"
  | "available_soon";

export const statusLabels: Record<CropStatus, string> = {
  currently_growing: "Currently growing",
  seasonal_harvest: "Seasonal harvest",
  coming_soon: "Coming soon",
  available_soon: "Available soon",
};

/** Visual family. It changes the panel behind the drawing, not the brand palette. */
export type CropTone = "raktshali" | "wheat" | "farm";

export type CropFact = { label: string; value: string };

export type CropChapter = {
  id: string;
  title: string;
  paragraphs: string[] | null;
};

export type CropUpdate = {
  title: string;
  paragraphs: string[];
};

export type CropAvailability = {
  title: string;
  paragraphs: string[];
};

export type Crop = {
  slug: string;
  name: string;
  summary: string;
  /** Null when the farm has not named the current season. */
  status: CropStatus | null;
  purchasable: boolean;
  pricePaise: number | null;
  /** Set only when this crop is explicitly offered for sale. */
  productSlug: string | null;
  description: string[] | null;
  /** Heading used only when `description` is present. */
  essayTitle: string;
  facts: CropFact[] | null;
  onThisFarm: string[] | null;
  inTheField: string[] | null;
  harvest: string[] | null;
  preparation: string[] | null;
  mediaId: string;
  heroMediaId: string;
  story: string[] | null;
  chapters: CropChapter[];
  season: string | null;
  fieldMediaId: string | null;
  photographIds: string[];
  updates: CropUpdate[];
  observations: string[] | null;
  availability: CropAvailability;
  /** A future pack or trace note. Null when the farm has not said this. */
  laterNote: string[] | null;
  tone: CropTone;
};

export const crops: Crop[] = [
  {
    slug: "raktshali-rice",
    name: "Raktshali rice",
    summary: "Our Raktshali rice comes from Mamoni. Choose a 500 g or 1 kg pack.",
    status: null,
    purchasable: false,
    pricePaise: null,
    productSlug: null,
    description: [
      "Raktshali grains vary from copper to light brown, with a few pale green grains in the mix.",
      "Try it with dal or in khichdi. A soak before cooking helps the grains soften.",
    ],
    essayTitle: "In the kitchen",
    facts: null,
    onThisFarm: [
      "We follow Subhash Palekar’s methods. We make Jeevamrit and Ghan Jeevamrit on the farm using dung and urine from our Gir cows.",
    ],
    inTheField: null,
    harvest: null,
    preparation: null,
    mediaId: "panicle",
    heroMediaId: "panicle",
    story: null,
    chapters: [],
    season: null,
    fieldMediaId: null,
    photographIds: [],
    updates: [],
    observations: null,
    availability: {
      title: "Packs and delivery",
      paragraphs: [
        "Choose 500 g or 1 kg and enter your PIN to see India Post charges before you order.",
      ],
    },
    laterNote: null,
    tone: "raktshali",
  },
  {
    slug: "bajra",
    name: "Whole bajra",
    summary: "Whole pearl millet from Mamoni, Rajasthan. Choose 500 g or 1 kg for khichdi or freshly ground flour.",
    status: null,
    purchasable: false,
    pricePaise: null,
    productSlug: null,
    essayTitle: "Bajra in the kitchen",
    description: [
      "For khichdi, rinse the grains and soak them overnight. Drain, crush them lightly and cook with moong dal until soft.",
      "For rotis, grind just what you need. Knead the flour with warm water and pat out the rotis while the dough is still warm.",
    ],
    facts: null,
    onThisFarm: null,
    inTheField: null,
    harvest: null,
    preparation: null,
    mediaId: "bajra-1",
    heroMediaId: "bajra-1",
    story: null,
    chapters: [],
    season: null,
    fieldMediaId: null,
    photographIds: [],
    updates: [],
    observations: null,
    availability: {
      title: "Packs and delivery",
      paragraphs: ["We pack the grain whole. Enter your PIN in the shop to see postage for your order."],
    },
    laterNote: null,
    tone: "farm",
  },
  {
    slug: "wheat",
    name: "Wheat",
    summary: "Grown at Ram Ganga Naturals.",
    status: null,
    purchasable: false,
    pricePaise: null,
    productSlug: null,
    description: [
      "We always knew who made the roti. For years, we couldn’t have told you who grew the wheat.",
      "Now we grow it ourselves in Mamoni. We began with vermicompost and later turned to natural farming, making our own preparations for the fields with what our Gir cows give us.",
    ],
    essayTitle: "The wheat behind a roti",
    facts: null,
    onThisFarm: [
      "Wheat is grown at Ram Ganga Naturals alongside Raktshali rice. The farm practices natural farming.",
    ],
    inTheField: null,
    harvest: null,
    preparation: null,
    mediaId: "wheat",
    heroMediaId: "wheat",
    story: null,
    chapters: [],
    season: null,
    fieldMediaId: null,
    photographIds: [],
    updates: [],
    observations: null,
    availability: {
      title: "Availability.",
      paragraphs: [
        "For wheat availability, contact the farm or join the harvest waitlist.",
      ],
    },
    laterNote: null,
    tone: "wheat",
  },
];

// Keep the wheat record for staff and past orders without listing it for sale.
export const publicCrops = crops.filter(crop => crop.slug === "raktshali-rice" || crop.slug === "bajra");

export function getCrop(slug: string): Crop | undefined {
  return publicCrops.find((crop) => crop.slug === slug);
}

export function otherCrops(slug: string): Crop[] {
  return publicCrops.filter((crop) => crop.slug !== slug);
}

export const cropPanelClass: Record<CropTone, string> = {
  raktshali: "bg-raktshali-soft",
  wheat: "bg-paper-raised",
  farm: "bg-green-soft",
};
