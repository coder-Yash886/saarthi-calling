// Updated and synced
// Synced and updated
// Finalized
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import { PublicChrome } from "@/components/layout/public-chrome";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Saarthi Calling — 1-Tap Calling & Lead Follow-Up CRM | Powered by Karya Saarthi",
  description:
    "India's smartest 1-tap calling & lead follow-up CRM by Karya Saarthi. Click-to-call dialer, WhatsApp follow-ups, visual deal pipeline and team analytics — built for telecallers, agents and field teams.",
  keywords: [
    "Saarthi Calling",
    "Karya Saarthi",
    "lead CRM India",
    "1-tap calling",
    "click to call CRM",
    "telecaller CRM",
    "WhatsApp follow-up",
    "real estate lead management",
    "deal pipeline",
  ],
  authors: [{ name: "Karya Saarthi", url: "https://www.karyasaarthi.com/" }],
  creator: "Karya Saarthi",
  publisher: "Karya Saarthi",
  metadataBase: new URL("https://saarthicalling.in"),
  alternates: { canonical: "/" },
  icons: {
    icon: "/favicon.ico",
    apple: "/images/karya-saarthi-logo.png",
    shortcut: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    siteName: "Saarthi Calling",
    title: "Saarthi Calling — Powered by Karya Saarthi",
    description: "1-tap calling, lead management, follow-up reminders, and deal pipeline CRM.",
    url: "https://saarthicalling.in",
    images: [{ url: "/saarthi-calling-logo.png", alt: "Saarthi Calling | Karya Saarthi — Your Trusted Work Companion" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Saarthi Calling — 1-Tap Calling & Lead CRM",
    description: "India's smartest 1-tap calling & lead follow-up CRM, powered by Karya Saarthi.",
    images: ["/saarthi-calling-logo.png"],
  },
  robots: { index: true, follow: true },
};

/* Runs before first paint so the saved theme applies with no flash
   and no white-on-white / dark-on-dark mismatch. */
const themeInitScript = `(function(){try{var t=localStorage.getItem("saarthi-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className={`min-h-full flex flex-col font-sans ${jakarta.variable}`}>
        <PublicChrome>{children}</PublicChrome>
      </body>
    </html>
  );
}
