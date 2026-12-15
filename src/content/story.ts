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
    title: "Why we began in 2021",
    paragraphs: [
      "When we asked our father why he started a farm, he spoke about milawat, the worry that something had been mixed into the food we bought. He wanted to know exactly where our grain came from.",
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
    title: "Our story",
    paragraphs: [
      "Our family started farming in Mamoni in 2021.",
      "Anjana Verma and S.N.S. run Ram Ganga Agro together. They grow Raktshali rice and wheat using natural farming methods.",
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
      "A good place to start the story of our wheat is with our cows. In Mamoni, we follow Subhash Palekar’s methods of natural farming.",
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
      "Our parents, Anjana Verma and S.N.S., run Ram Ganga Agro in Mamoni, Rajasthan. The family began farming in 2021 with a question we still like to ask over a meal. Who grew the grain?",
    ],
    status: "draft",
  },
  {
    id: "farm-index-story",
    page: "farm-index",
    kind: "opening",
    title: "Our story",
    paragraphs: [
      "The worry about milawat that led our parents to grow their own food.",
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
    status: "placeholder",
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
