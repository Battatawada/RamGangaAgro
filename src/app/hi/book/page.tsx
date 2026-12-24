import { BookingPage, type BookingPageProps } from "@/components/BookingPage";
import { hindiMeta } from "../shared";
export const metadata = hindiMeta("/book");
export default function Page(props: BookingPageProps) {
  return <BookingPage {...props} hi />;
}
