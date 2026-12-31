import { SUPPORT_EMAIL } from "@/lib/site";
import { BackButton } from "@/components/ui/back-button";

export default function Terms() {
  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-12 sm:px-8 sm:py-20">
        <BackButton className="mb-8" />
        <div className="mx-auto w-full max-w-3xl min-w-0">
          <h1 className="text-3xl font-bold text-foreground mb-6">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>
          <div className="min-w-0 break-words rounded-2xl border border-border bg-card p-5 text-muted-foreground leading-relaxed sm:p-8">
            <p>Welcome to Saarthi Calling. By accessing or using our platform, you agree to these terms.</p>
            <p className="mt-4"><strong>Eligibility:</strong> You must be at least 18 years old to create an account.</p>
            <p className="mt-4"><strong>Use of Service:</strong> Use the platform for lawful purposes only. Do not misuse the dialer for spam or harassment.</p>
            <p className="mt-4"><strong>Accounts:</strong> You are responsible for maintaining the confidentiality of your account credentials.</p>
            <p className="mt-4"><strong>Termination:</strong> We may suspend or terminate accounts that violate these terms.</p>
            <p className="mt-4"><strong>Contact:</strong> {SUPPORT_EMAIL}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
