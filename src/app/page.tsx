import { Suspense } from "react";
import { Hero } from "@/components/sections/hero";
import { Features } from "@/components/sections/features";
import { DEFAULT_SITE_CALLING_CONTENT } from "@/lib/siteContent";
import { fetchSiteCallingContent } from "@/lib/siteContentServer";

async function LandingContent() {
  const content = (await fetchSiteCallingContent()) ?? DEFAULT_SITE_CALLING_CONTENT;
  return (
    <div className="flex flex-1 flex-col bg-background w-full">
      <main className="flex-1">
        <Hero content={content} />
        <Features content={content} />
      </main>
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col bg-background w-full">
          <main className="flex-1">
            <Hero content={DEFAULT_SITE_CALLING_CONTENT} />
            <Features content={DEFAULT_SITE_CALLING_CONTENT} />
          </main>
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
