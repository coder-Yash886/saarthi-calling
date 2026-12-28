"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const key = "ks-landing-theme";
const read = () => localStorage.getItem(key) === "dark";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

export default function LandingTheme() {
  const dark = useSyncExternalStore(subscribe, read, () => false);
  useEffect(() => {
    document.documentElement.dataset.ksTheme = dark ? "dark" : "light";
    return () => document.documentElement.removeAttribute("data-ks-theme");
  }, [dark]);

  function toggle() {
    localStorage.setItem(key, dark ? "light" : "dark");
    window.dispatchEvent(new Event(key));
  }

  return <button className="ks-theme-toggle" type="button" onClick={toggle}
    aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
    {dark ? <Sun size={19} /> : <Moon size={19} />}
  </button>;
}
