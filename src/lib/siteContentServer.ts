import { normalizeSiteCallingContent, type SiteCallingContent } from "./siteContent";

const crmOrigin = () =>
  (process.env.CRM_API_URL || "https://crm.karyasaarthi.com").trim().replace(/\/+$/, "").replace(/\/api(\/v1)?$/, "");

export async function fetchSiteCallingContent(): Promise<SiteCallingContent | null> {
  try {
    const res = await fetch(`${crmOrigin()}/api/public/site-calling`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { content?: unknown };
    return normalizeSiteCallingContent(data.content);
  } catch {
    return null;
  }
}
