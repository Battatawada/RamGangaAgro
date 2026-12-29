import { BajraGuide } from "@/components/BajraGuide";
import { hindiFarm, hindiMeta, Trail } from "../../shared";

export const metadata = hindiMeta("/grow/bajra");

export default async function Bajra() {
  const { photos } = await hindiFarm();
  return <>
    <Trail path="/grow/bajra" />
    <BajraGuide hi photos={photos} />
  </>;
}
