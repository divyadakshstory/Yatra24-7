import Checkout from "../components/Checkout";
export const metadata = {
  title: "Book your cab | Yatra 24-7",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page() {
  return <Checkout view="book" />;
}
