import { PhotoEditor } from "./photo";
import { useState } from "react";
import { Sun, Moon, Settings, LogOut } from "lucide-react";
import { useDashboardTheme } from "@/components/layout/theme-toggle";

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
}

export function Profile({
  photo,
  updatePhoto,
  account,
  name,
  update,
  settings,
}: {
  photo: string;
  updatePhoto: (url: string) => void;
  account: { name: string; email: string; role?: string };
  name: string;
  update: (value: string) => void;
  settings: () => void;
}) {
  const { theme, setTheme } = useDashboardTheme();
  const [draft, setDraft] = useState(name);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <main className="work profile">
      <header>
        <h1>Profile</h1>
        <button className="action" onClick={settings}>
          <Settings size={16} /> Settings
        </button>
      </header>
      <div className="work-grid">
        <section className="dc identity">
          <div
            className="portrait"
            style={
              photo ? { backgroundImage: "url(" + photo + ")" } : undefined
            }
          >
            {!photo && initials(name)}
          </div>
          <PhotoEditor
            photo={photo}
            email={account.email}
            update={updatePhoto}
          />
          <h2>{name}</h2>
          <p>{account.email}</p>
          <span>{account.role || "Workspace administrator"}</span>
          <button
            disabled={busy}
            className="action"
            onClick={async () => {
              setBusy(true);
              try {
                const r = await fetch("/api/calling/session", {
                  method: "DELETE",
                });
                if (!r.ok) throw Error();
                sessionStorage.removeItem("ks-demo-notes");
                location.replace("/login");
              } catch {
                setNotice("Sign out failed. Please try again.");
                setBusy(false);
              }
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </section>
        <div>
          <form
            className="dc"
            onSubmit={async (e) => {
              e.preventDefault();
              const value = draft.trim();
              if (!value) return;
              setSaving(true);
              setNotice("");
              try {
                const res = await fetch("/api/calling/profile", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name: value }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                  setNotice(data.error || "Unable to save display name.");
                  return;
                }
                try {
                  localStorage.setItem("ks-profile:" + account.email, value);
                } catch {}
                update(value);
                setDraft(value);
                setNotice(
                  data.persisted
                    ? "Display name saved."
                    : "Display name saved on this browser.",
                );
              } catch {
                setNotice("Unable to connect. Please try again.");
              } finally {
                setSaving(false);
              }
            }}
          >
            <h2>Account details</h2>
            <label>
              Display name
              <input
                maxLength={48}
                autoComplete="nickname"
                required
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setNotice("");
                }}
              />
            </label>
            <p>Your display name and initials are saved on this browser.</p>
            <label>
              Sign-in email
              <input type="email" readOnly value={account.email} />
            </label>
            <header>
              <span role="status">{notice}</span>
              <button
                className="action primary"
                disabled={saving || !draft.trim() || draft.trim() === name}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </header>
          </form>
          <section className="dc">
            <h2>Appearance</h2>
            <div
              role="group"
              aria-label="Dashboard appearance"
              className="theme-options"
            >
              {(["light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  aria-pressed={theme === t}
                  onClick={() => setTheme(t)}
                >
                  <span
                    className={"theme-preview " + t + "-preview"}
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  {t === "light" ? <Sun size={17} /> : <Moon size={17} />}
                  {t === "light" ? "Light" : "Dark"} mode
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
