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
  return hindiMeta("/journal/"+slug, post?.title);
}

export default async function Article({ params }: Props) {
  const { slug } = await params;
  const [post] = await hindiPosts(slug);
  if (!post) notFound();
  const { photos } = await hindiFarm();
  const cover = journalCovers.get(slug);
  return <>
    <Trail path={"/journal/"+slug} title={post.title} />
    <JournalEntry title={post.title} date={post.date} byline={post.byline === "Ram Ganga Agro" ? "राम गंगा एग्रो" : post.byline}
      paragraphs={post.body} cover={cover === "calves" ? <HerdGallery hindi photos={photos} /> : cover && <FarmView photos={photos} slot={cover} priority />} />
    <div className="container-page pb-16">
      <More paths={[...post.cropSlugs.map(c => "/grow/"+c), "/grow","/our-farm/practices","/journal"]} />
    </div>
  </>;
}
