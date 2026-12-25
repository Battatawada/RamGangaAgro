import { JournalCard } from "@/components/JournalCard";
import { journalCovers } from "@/content/journal-covers";
import { hindiPosts } from "./posts";
import { hindiFarm, hindiMeta, Trail } from "../shared";

export async function generateMetadata() {
  return hindiMeta("/journal", undefined, undefined, (await hindiPosts()).length > 0);
}

export default async function Journal() {
  const [posts, { photos }] = await Promise.all([hindiPosts(), hindiFarm()]);
  return <>
    <Trail path="/journal" />
    <div className="container-page section">
      <h1 className="type-h1">खेत की डायरी</h1>
      <p className="type-deck my-7">मामोनी, राजस्थान से हमारे घर और खेत के क़िस्से।</p>
      {!posts.length && <p>अभी कोई लेख प्रकाशित नहीं हुआ है।</p>}
      <ul className="grid list-none gap-8 p-0">
        {posts.map(post => {
          const photo = photos.find(p => p.slot === journalCovers.get(post.slug));
          return <li key={post.slug}>
            <JournalCard hindi {...post} href={"/hi/journal/"+post.slug}
              media={photo ? { src: "/farm-photo/"+photo.slot, alt: photo.description } : null} />
          </li>;
        })}
      </ul>
    </div>
  </>;
}
