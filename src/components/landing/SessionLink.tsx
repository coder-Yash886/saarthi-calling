"use client";
import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const Session = createContext(false);

export function useSignedIn() {
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    let request: AbortController | undefined;
    async function check() {
      request?.abort();
      const controller = (request = new AbortController());
      try {
        const result = await fetch("/api/calling/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (result.ok) {
          const data = await result.json();
          if (!controller.signal.aborted) setSigned(data.signedIn === true);
        }
      } catch {
        /* Keep the current link during network interruptions. */
      }
    }
    check();
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      request?.abort();
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  return signed;
}
export function SessionProvider({ children }: { children: ReactNode }) {
  return <Session.Provider value={useSignedIn()}>{children}</Session.Provider>;
}
export function SessionLink({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const signed = useContext(Session);
  return (
    <Link className={className} href={signed ? "/dashboard" : "/login"}>
      {signed ? "Dashboard" : "Sign in"}
      {children}
    </Link>
  );
}
