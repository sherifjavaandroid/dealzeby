import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/go/", "/lp/", "/api/"],
    },
    sitemap: "https://the-paramedics.org/sitemap.xml",
  };
}
