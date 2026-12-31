import { SUPPORT_EMAIL } from "@/lib/site";
import { BackButton } from "@/components/ui/back-button";

export default function Privacy() {
  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-12 sm:px-8 sm:py-20">
        <BackButton className="mb-8" />
        <div className="mx-auto w-full max-w-3xl min-w-0">
          <h1 className="text-3xl font-bold text-foreground mb-6">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>
          <div className="min-w-0 break-words rounded-2xl border border-border bg-card p-5 text-muted-foreground leading-relaxed sm:p-8">
            <p>Saarthi Calling (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) respects your privacy. This policy explains how we collect, use, and protect your information.</p>
            <p className="mt-4"><strong>Information we collect:</strong> Contact details, call logs, lead data, and usage analytics.</p>
            <p className="mt-4"><strong>How we use it:</strong> To provide the CRM service, route calls, send follow-up reminders, and improve the platform.</p>
            <p className="mt-4"><strong>Data sharing:</strong> We do not sell your data. Data is processed on secure infrastructure.</p>
            <p className="mt-4"><strong>Contact:</strong> {SUPPORT_EMAIL}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
