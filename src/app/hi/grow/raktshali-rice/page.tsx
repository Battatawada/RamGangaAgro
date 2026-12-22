import { Crop } from "../Crop";
import { hindiMeta } from "../../shared";

export const metadata = hindiMeta("/grow/raktshali-rice");

export default function Page() {
  return <Crop />;
}
