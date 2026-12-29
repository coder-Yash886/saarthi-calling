import { BackButton } from "@/components/ui/back-button";

export default function Terms() {
  return (
    <div className="flex flex-1 flex-col bg-background w-full">
      <main className="flex-1 py-20 px-4 md:px-8">
        <BackButton className="mb-8" />
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold text-foreground mb-6">Terms &amp; Conditions</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>
          <div className="rounded-2xl border border-border bg-card p-8 text-muted-foreground leading-relaxed">
            <p>Welcome to Saarthi Calling. By accessing or using our platform, you agree to these terms.</p>
            <p className="mt-4"><strong>Eligibility:</strong> You must be at least 18 years old to create an account.</p>
            <p className="mt-4"><strong>Use of Service:</strong> Use the platform for lawful purposes only. Do not misuse the dialer for spam or harassment.</p>
            <p className="mt-4"><strong>Accounts:</strong> You are responsible for maintaining the confidentiality of your account credentials.</p>
            <h2 id="consent" className="mt-6 font-bold text-foreground">Calling consent</h2>
            <p>Before importing names or dialing, confirm permission to use the data and contact each person for the stated purpose. Keep evidence of consent. Identify the organization, disclose AI use and obtain permission before recording. Respect calling hours and do-not-disturb preferences.</p>
            <p className="mt-4">Stop on request. Remove the number from active provider campaigns and future lists. Pausing a dashboard queue does not stop provider calls.</p>
            <p className="mt-4"><strong>Plans and usage.</strong> Confirm subscription terms and provider charges before activation. Dashboard estimates are informational. Actual usage and balances come from your calling provider.</p>
            <p className="mt-4"><strong>Termination:</strong> We may suspend or terminate accounts that violate these terms.</p>
            <p className="mt-4"><strong>Contact:</strong> support@karyasaarthi.com</p>
          </div>
        </div>
      </main>
    </div>
  );
}
