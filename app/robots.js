export const dynamic = "force-static";
export default function robots() {
  if (
    process.env.EXPORT_PREVIEW === "1" ||
    process.env.VERCEL_ENV === "preview"
  )
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/desk"],
    },
    sitemap: "https://www.yatra24-7.com/sitemap.xml",
  };
}
