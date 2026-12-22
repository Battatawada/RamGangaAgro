import { Crop } from "../Crop";
import { hindiMeta } from "../../shared";

export const metadata = hindiMeta("/grow/wheat");

export default function Page() {
  return <Crop wheat />;
}
