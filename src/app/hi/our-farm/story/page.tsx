import Link from "next/link";
import { FarmView } from "@/components/FarmView";
import { hindiFarm, hindiMeta, Trail } from "../../shared";

export const metadata = hindiMeta("/our-farm/story");

export default async function Story() {
  const { photos, farm } = await hindiFarm();
  const [lead, ...body] = farm.story?.split(/\n\s*\n/) ?? [];
  return <>
    <Trail path="/our-farm/story" />
    <article className="container-page section">
      <div className="family-spread">
        <div>
          <h1 className="type-h1">अपना अनाज उगाने की शुरुआत</h1>
          <p className="type-deck mt-6">{lead || "मामोनी में हमारे खेत की कहानी।"}</p>
          <p className="mt-5">{[farm.founded && "साल " + farm.founded + " से खेती", farm.founders].filter(Boolean).join(" · ")}</p>
        </div>
        <FarmView photos={photos} slot="garden" priority />
      </div>
      <div className="farm-essay space-y-5">
        {body.map((text, i) => <p key={i}>{text}</p>)}
        <Link className="text-link" href="/hi/our-farm/practices">हमारी गिर गायों से मिलिए</Link>
      </div>
    </article>
  </>;
}
