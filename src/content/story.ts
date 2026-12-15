/**
 * Editorial containers. A chapter is a place for the farm’s words. Status
 * says whether those words may be read as fact.
 *
 * `approved` — the project owner has allowed the sentence on the public site.
 * `draft` — a holding sentence from the page specifications, still waiting
 * for the farm.
 * `placeholder` — an honest gap. It is not a fact about the land.
 */

export type CopyStatus = "approved" | "draft" | "placeholder";

export type StoryKind =
  | "opening"
  | "from-the-land"
  | "growing-now"
  | "crop-chapter"
  | "seasonal-note"
  | "field-observation"
  | "journey-ahead"
  | "journal-entry"
  | "what-comes-next";

export type StoryChapter = {
  id: string;
  page: string;
  kind: StoryKind;
  eyebrow?: string;
  title: string;
  paragraphs: string[];
  status: CopyStatus;
  mediaId?: string;
  href?: string;
  linkLabel?: string;
};

export const storyChapters: StoryChapter[] = [
  {
    id: "home-opening",
    page: "home",
    kind: "opening",
    eyebrow: "Ram Ganga Agro",
    title: "Good food begins long before the table.",
    paragraphs: ["A farm, its crops, and the journey from the land to the table."],
    status: "draft",
  },
  {
    id: "home-intro",
    page: "home",
    kind: "opening",
    eyebrow: "The farm",
    title: "A place in the family",
    paragraphs: [
      "Ganga, Yamuna and Santoshi share a cowshed in Mamoni. To understand the part our Gir cows play in growing grain, it helps to know what we mean when we call them Gau Mata.",
    ],
    status: "draft",
    href: "/our-farm/story",
    linkLabel: "Read our family’s story",
  },
  {
    id: "home-natural",
    page: "home",
    kind: "from-the-land",
    eyebrow: "The approach",
    title: "Natural farming.",
    paragraphs: [
      "Our cows are part of how we grow rice and wheat. Following Subhash Palekar’s methods, we use by-products from our cows to make preparations for the fields.",
    ],
    status: "draft",
    mediaId: "seeds",
    href: "/our-farm/practices",
    linkLabel: "Read about the practice",
  },
  {
    id: "home-wheat",
    page: "home",
    kind: "crop-chapter",
    eyebrow: "Wheat",
    title: "Wheat in Mamoni",
    paragraphs: [
      "We grow wheat alongside Raktshali rice.",
    ],
    status: "draft",
    mediaId: "wheat",
    href: "/grow/wheat",
    linkLabel: "Read the wheat story",
  },
  {
    id: "farm-story",
    page: "story",
    kind: "opening",
    title: "Before the flour, a field",
    paragraphs: [
      "A family can pass down a recipe for generations and still have no idea who grew the wheat. In our kitchen, that was the one part of the story we couldn’t tell.",
      "That gap weighed on our father, S.N.S. He had seen enough of milawat, the adulteration of food, to feel uneasy about what families were taking home from the market. It saddened him that so much care could go into a meal and so much uncertainty into the first ingredient.",
      "In 2021, our parents gave that concern a very practical answer. Our father set up Ram Ganga Agro in the name of our mother, Anjana Verma. In Mamoni, a village in Rajasthan’s Baran district, the two of them began learning to grow the food they wanted to bring home.",
      "They started with vermicompost. In time, their search for a better crop led them to Subhash Palekar’s approach to natural farming. Today the two of them make their own preparations for the fields with what their Gir cows provide.",
      "These days, when we sit down to rice and roti, we can trace the meal a little further back. Past the kitchen, past the market, all the way to our parents’ fields in Mamoni."
    ],
    status: "draft",
    href: "/grow",
    linkLabel: "What we grow",
  },
  {
    id: "farm-story-gap",
    page: "story",
    kind: "what-comes-next",
    title: "A question for the farm?",
    paragraphs: [
      "Tell us which grain interests you and what you would like to know about growing it.",
    ],
    status: "draft",
    href: "/contact",
    linkLabel: "Write to the farm",
  },
  {
    id: "farm-land",
    page: "land",
    kind: "from-the-land",
    title: "Mamoni, Rajasthan",
    paragraphs: [
      "Our fields are in Mamoni, a village in Shahbad tehsil in the Baran district of Rajasthan. This is where our family began growing grain in 2021.",
    ],
    status: "draft",
    mediaId: "contours",
  },
  {
    id: "farm-land-note",
    page: "land",
    kind: "field-observation",
    title: "Finding the farm",
    paragraphs: [
      "For directions or a visit enquiry, please contact us before making travel plans.",
    ],
    status: "draft",
  },
  {
    id: "farm-practices",
    page: "practices",
    kind: "opening",
    eyebrow: "The practice",
    title: "Natural farming.",
    paragraphs: [
      "A crop has a season. Caring for our Gir herd is a year-round promise. Here in Mamoni, the two shape how our family farms.",
    ],
    status: "draft",
    mediaId: "seeds",
  },
  {
    id: "practices-meaning",
    page: "practices",
    kind: "crop-chapter",
    title: "Ask about a crop",
    paragraphs: [
      "If you would like to know how we prepare a field, sow a crop or tend it through the season, send us your question. Please mention rice or wheat so we can answer for the right crop.",
    ],
    status: "draft",
    href: "/contact",
    linkLabel: "Ask the farm",
  },
  {
    id: "practices-land",
    page: "practices",
    kind: "from-the-land",
    title: "Where we grow",
    paragraphs: [
      "Our fields are in Mamoni village, Shahbad tehsil, in the Baran district of Rajasthan.",
    ],
    status: "draft",
    href: "/our-farm/the-land",
    linkLabel: "Read about the land",
  },
  {
    id: "practices-field",
    page: "practices",
    kind: "field-observation",
    title: "At harvest",
    paragraphs: [
      "Join the waitlist for one email when the next harvest is ready.",
    ],
    status: "draft",
    mediaId: "contours",
    href: "/follow",
    linkLabel: "Join the waitlist",
  },
  {
    id: "farm-opening",
    page: "farm",
    kind: "opening",
    eyebrow: "Ram Ganga Agro",
    title: "Our farm in Mamoni",
    paragraphs: [
      "Our parents, Anjana Verma and S.N.S., grow rice and wheat here in Baran district. Follow the grain back to the fields and you’ll find another part of our family at work in the cowshed.",
    ],
    status: "draft",
  },
  {
    id: "farm-index-story",
    page: "farm-index",
    kind: "opening",
    title: "Our story",
    paragraphs: [
      "How a question about the wheat in a family recipe led Anjana Verma and S.N.S. to the fields of Mamoni.",
    ],
    status: "draft",
    href: "/our-farm/story",
    linkLabel: "Read our story",
    mediaId: "mark",
  },
  {
    id: "farm-index-land",
    page: "farm-index",
    kind: "from-the-land",
    title: "The land",
    paragraphs: [
      "Find out where our fields are in Baran district, Rajasthan.",
    ],
    status: "draft",
    href: "/our-farm/the-land",
    linkLabel: "Read about the land",
    mediaId: "contours",
  },
  {
    id: "farm-index-practices",
    page: "farm-index",
    kind: "crop-chapter",
    title: "Natural farming",
    paragraphs: [
      "How our family moved from vermicompost to Subhash Palekar’s methods, and where the cows come in.",
    ],
    status: "draft",
    href: "/our-farm/practices",
    linkLabel: "Read about the practice",
    mediaId: "seeds",
  },
  {
    id: "farm-index-growing",
    page: "farm-index",
    kind: "growing-now",
    title: "What we grow",
    paragraphs: [
      "Explore Raktshali rice and wheat, and check harvest availability.",
    ],
    status: "draft",
    href: "/grow",
    linkLabel: "What we grow",
    mediaId: "grain",
  },
  {
    id: "farm-index-notes",
    page: "farm-index",
    kind: "field-observation",
    title: "Harvest updates",
    paragraphs: [
      "Leave your email address for a single note when the next harvest is ready.",
    ],
    status: "approved",
    mediaId: "seasonal-line",
    href: "/follow",
    linkLabel: "Join the waitlist",
  },
  {
    id: "grow-now",
    page: "grow",
    kind: "growing-now",
    title: "What we grow.",
    paragraphs: [
      "Our fields in Mamoni, Rajasthan, grow Raktshali rice and wheat. Select a crop to learn about the grain and enquire about availability.",
    ],
    status: "draft",
  },
];

export function chaptersFor(page: string): StoryChapter[] {
  return storyChapters.filter((chapter) => chapter.page === page);
}

export function chapterById(id: string): StoryChapter | undefined {
  return storyChapters.find((chapter) => chapter.id === id);
}

/**
 * The shape of the public story. These are reading stops, not a claim that
 * a particular task happens on the farm.
 */
export const landToTable: { n: string; title: string; text: string; href: string }[] = [
  {
    n: "01",
    title: "The land",
    text: "Mamoni village in Baran district, Rajasthan.",
    href: "/our-farm/the-land",
  },
  {
    n: "02",
    title: "Growing",
    text: "Ask about natural farming in our fields.",
    href: "/our-farm/practices",
  },
  {
    n: "03",
    title: "The crop",
    text: "Explore Raktshali rice and wheat.",
    href: "/grow",
  },
  {
    n: "04",
    title: "The harvest",
    text: "Get one email when the grain is ready.",
    href: "/follow",
  },
  {
    n: "05",
    title: "Enquiries",
    text: "Write to the farm about either grain.",
    href: "/contact",
  },
];
