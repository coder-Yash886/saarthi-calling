import { BackButton } from "@/components/ui/back-button";

export default function About() {
  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-12 sm:px-8 sm:py-20">
        <BackButton className="mb-8" />
        <div className="mx-auto w-full max-w-3xl min-w-0">
          <h1 className="text-3xl font-bold text-foreground mb-6">About Saarthi Calling</h1>
          <p className="text-muted-foreground mb-8">
            Saarthi Calling is a 1-tap calling & lead follow-up CRM built for telecallers, agents, and field teams.
          </p>
          <p className="text-muted-foreground mb-8">
            Powered by Karya Saarthi, we help businesses close more deals with structured call logging, in-app
            WhatsApp follow-ups, and a visual deal pipeline.
          </p>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-8">
            <h3 className="font-bold text-foreground mb-4">Our Mission</h3>
            <p className="text-muted-foreground">
              To make every call count and ensure no lead ever slips through the cracks.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
