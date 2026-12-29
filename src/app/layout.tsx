import { origin, title, description } from "@/lib/calling-site";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import { PublicChrome } from "@/components/layout/public-chrome";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title, description,
  metadataBase: new URL(origin),
  publisher: "Karya Saarthi",
  icons: { apple: "/images/karya-saarthi-logo.png" },
  openGraph: {
    type: "website", siteName: "Saarthi Calling", title, description,
    images: [{url: "/saarthi-calling-logo.png", alt: "Saarthi Calling by Karya Saarthi"}],
  },
  twitter: { card: "summary", title, description, images: ["/saarthi-calling-logo.png"] },
  robots: { index: true, follow: true },
};

/* Runs before first paint so the saved theme applies with no flash
   and no white-on-white / dark-on-dark mismatch. */
const themeInitScript = `(function(){try{if(localStorage.getItem("ks-landing-theme")==="dark")document.documentElement.dataset.ksTheme="dark";var t=localStorage.getItem("saarthi-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`;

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
