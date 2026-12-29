import type { MetadataRoute } from "next";
import { origin } from "@/lib/calling-site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/about", "/features", "/how-it-works", "/pricing", "/contact", "/privacy", "/terms"]
    .map(path => ({ url: origin + path }));
}
