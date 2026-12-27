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
      "Hold a handful of Raktshali close to the light and you can pick out the colours one by one. Some grains are the colour of copper. Others are pale brown, with the occasional hint of green.",
      "We wanted you to see the grain as we see it in Mamoni. The two farm photographs show the rice up close and from a little further away.",
    ],
    essayTitle: "A handful from Mamoni",
    facts: null,
    onThisFarm: [
      "Raktshali (also spelled Rakthashali or Raktashali) is grown at Ram Ganga Naturals in Mamoni. The farm practices natural farming.",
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
      title: "Booking rice for home",
      paragraphs: [
        "Choose a pack size and tell us where to send it. We’ll check stock and confirm the delivery cost with you before setting your rice aside.",
      ],
    },
    laterNote: null,
    tone: "raktshali",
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

// Keep the wheat record for staff and past orders while only rice is on display.
export const publicCrops = crops.filter(crop => crop.slug === "raktshali-rice");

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
