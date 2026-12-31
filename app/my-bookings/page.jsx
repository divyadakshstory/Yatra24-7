import Checkout from "../components/Checkout";
export const metadata = {
  title: "My bookings | Yatra 24-7",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page() {
  return <Checkout view="my-bookings" />;
}
