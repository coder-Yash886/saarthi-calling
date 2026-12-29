import type { MetadataRoute } from "next";
import { origin } from "@/lib/calling-site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard"] },
    sitemap: origin + "/sitemap.xml",
  };
}
