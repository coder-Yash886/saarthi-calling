import { BackButton } from "@/components/ui/back-button";

export default function Privacy() {
  return (
    <div className="flex flex-1 flex-col bg-background w-full">
      <main className="flex-1 py-20 px-4 md:px-8">
        <BackButton className="mb-8" />
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold text-foreground mb-6">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>
          <div className="rounded-2xl border border-border bg-card p-8 text-muted-foreground leading-relaxed">
            <p>Saarthi Calling (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) respects your privacy. This policy explains how we collect, use, and protect your information.</p>
            <p className="mt-4"><strong>Information we collect:</strong> Contact details, call logs, lead data, and usage analytics.</p>
            <p className="mt-4"><strong>How we use it:</strong> To provide the CRM service, route calls, send follow-up reminders, and improve the platform.</p>
            <p className="mt-4"><strong>Data sharing:</strong> Approved members of your workspace can view lead and call information. Calling providers process phone numbers and may supply recordings, transcripts, summaries and outcomes. Recording playback contacts the provider.</p>
            <p className="mt-4"><strong>Storage and access.</strong> We store workspace records in MySQL. Profile edits and theme preferences may be stored in the browser. Records remain until removed by the workspace operator. Provider copies follow the provider’s retention settings.</p>
            <p className="mt-4"><strong>Your choices.</strong> Ask the calling organization to stop calls or contact support to request access, correction or deletion. Include the organization and approximate call date. Never email passwords or verification codes.</p>
            <p className="mt-4"><strong>Contact:</strong> support@karyasaarthi.com</p>
          </div>
        </div>
      </main>
    </div>
  );
}
