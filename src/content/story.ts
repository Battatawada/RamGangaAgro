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
    eyebrow: "Ram Ganga Naturals",
    title: "Good food begins long before the table.",
    paragraphs: ["A farm, its crops, and the journey from the land to the table."],
    status: "draft",
  },
  {
    id: "home-intro",
    page: "home",
    kind: "opening",
    eyebrow: "The farm",
    title: "Our Gir herd",
    paragraphs: [
      "What does a cowshed have to do with a field of rice? We make the preparations we use on our soil here in Mamoni, with dung and urine from our own Gir cows.",
    ],
    status: "draft",
    href: "/our-farm/story",
    linkLabel: "Read our story",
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
      "We can pass a recipe down for generations and still have no idea who grew the wheat. In our kitchen, that was the one part of the story we couldn’t tell.",
      "What troubled us most at the market was milawat, the adulteration of food. We took such care over every meal, yet we knew so little about the grain we brought home.",
      "In 2021, we decided to grow it ourselves. We began farming in Mamoni, a village in Rajasthan’s Baran district.",
      "We started with vermicompost. As we looked for ways to grow a better crop, we turned to Subhash Palekar’s approach to natural farming. Today we make our own preparations for the fields using what our Gir cows give us.",
      "These days, when we sit down to rice and roti, we can trace the meal all the way back to our own fields in Mamoni."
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
      "From the boundary, the whole field looks green. Come a little closer and you can see the earth between the rows, the irrigation lines and, in the low spots, a little of the sky reflected in the water.",
      "This is Mamoni, in Shahbad tehsil of Rajasthan’s Baran district. We’ve farmed here since 2021.",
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
    title: "Natural farming in Mamoni",
    paragraphs: [
      "Sowing and harvest give the year its shape here. The morning after the last sack of grain comes in, there’s still fresh fodder to take to the cowshed.",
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
    eyebrow: "Ram Ganga Naturals",
    title: "Our farm in Mamoni",
    paragraphs: [
      "We began with a question about the grain we brought home from the market. Today we can show you where our rice and wheat grow, right down to the rows where the first shoots appear.",
    ],
    status: "draft",
  },
  {
    id: "farm-index-story",
    page: "farm-index",
    kind: "opening",
    title: "Our story",
    paragraphs: [
      "How a question about the wheat in a family recipe led us to the fields of Mamoni.",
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
      "How we moved from vermicompost to Subhash Palekar’s methods, and where the cows come in.",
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
