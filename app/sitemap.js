import { business } from "./rides.mjs";
export const dynamic = "force-static";
export default function sitemap() {
  return [
    "",
    "routes",
    "services",
    "about",
    "contact",
    "pricing",
    "cancellation",
    "terms-and-conditions",
    "privacy-policy",
    "delete-account",
  ].map((path) => ({
    url: business.site + "/" + path,
    priority: path ? 0.6 : 1,
  }));
}
