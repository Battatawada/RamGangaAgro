import { metadataFor } from "@/content/seo";
import { BookingPage, type BookingPageProps } from "@/components/BookingPage";
export const metadata = {
  ...metadataFor("/book"),
};
export default function Page(props: BookingPageProps) {
  return <BookingPage {...props} />;
}
