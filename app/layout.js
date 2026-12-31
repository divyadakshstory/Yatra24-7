import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import "./travel.css";
import { business } from "./rides.mjs";

export const metadata = {
  metadataBase: new URL(business.site),
  title: "Yatra 24-7 | Book a cab in Bihar",
  description:
    "Plan one-way and return trips, local rentals and airport pickups in Bihar. Check route estimates and book a cab online with Yatra 24-7.",
  icons: { icon: "/yatra-logo.webp", apple: "/yatra-logo.webp" },
  openGraph: { siteName: business.brand, images: ["/expressway.webp"] },
  ...((process.env.EXPORT_PREVIEW === "1" ||
    process.env.VERCEL_ENV === "preview") && {
    robots: { index: false, follow: false },
  }),
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
