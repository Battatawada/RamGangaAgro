import Link from "next/link";
import { publishedPosts } from "@/server/farm-content";
import { notFound } from "next/navigation";
import { JournalEntry } from "@/components/story/StorySections";
import { HerdGallery } from "@/components/HerdGallery";
import { FarmView } from "@/components/FarmView";
import { journalCovers } from "@/content/journal-covers";
import { hindiPosts } from "../posts";
import { hindiFarm, hindiMeta, More, Trail } from "../../shared";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const [post] = await hindiPosts(slug);
  return hindiMeta("/journal/"+slug, post?.title, post?.excerpt, !!post);
}

export default async function Article({ params }: Props) {
  const { slug } = await params;
  const [post] = await hindiPosts(slug);
  if (!post) {
    if (!(await publishedPosts(slug))[0]) notFound();
    return <div className="container-page section">
      <h1 className="type-h2">इस लेख का हिन्दी अनुवाद अभी उपलब्ध नहीं है।</h1>
      <a className="text-link mt-5 inline-block" href={"/journal/"+slug}>अंग्रेज़ी में पढ़ें</a>
      <Link className="text-link ml-5" href="/hi/journal">खेत की डायरी</Link>
    </div>;
  }
  const { photos } = await hindiFarm();
  const cover = journalCovers.get(slug);
  return <>
    <Trail path={"/journal/"+slug} title={post.title} />
    <JournalEntry title={post.title} date={post.date} byline={post.byline}
      paragraphs={post.body} cover={cover === "calves" ? <HerdGallery hindi photos={photos} /> : cover && <FarmView photos={photos} slot={cover} priority />} />
    <div className="container-page pb-16">
      <More paths={[...post.cropSlugs.map(c => "/grow/"+c), "/grow","/our-farm/practices","/journal"]} />
    </div>
  </>;
}
