"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/core/contract";
import { listProfiles } from "@/core/data";
import type { RolePanelProps, StagePanelProps } from "@/core/registry/types";
import { CopyLink } from "./CopyLink";
import { Onboarding } from "./Onboarding";
import { clearMe, getMe, profileUrl, setMe } from "./lib/session";

/**
 * Auf `/r/<profil>`: Wer den Link öffnet, ist auf diesem Gerät angemeldet.
 * Zeigt den eigenen Link für weitere Geräte und „Abmelden“.
 */
export function ProfileRolePanel({ profile }: RolePanelProps) {
  const router = useRouter();
  const url = useSyncExternalStore(noop, () => profileUrl(profile.id), () => "");
  useEffect(() => setMe(profile.id), [profile.id]);

  return (
    <details className="rounded-2xl border border-line p-4">
      <summary className="cursor-pointer text-sm text-muted">Angemeldet als {profile.name} · Link für andere Geräte</summary>
      <div className="mt-3 flex flex-col gap-3">
        {url && <CopyLink url={url} />}
        <div>
          <button
            type="button"
            className="rounded-full border border-line px-4 py-2 text-sm"
            onClick={() => {
              clearMe();
              router.push("/stage");
            }}
          >
            Abmelden
          </button>
        </div>
      </div>
    </details>
  );
}

/**
 * Auf `/stage`: Onboarding zum Anlegen + Liste aller Profile mit Link.
 * Bis die Startseite einen Einstieg hat (Core-Issue), legt man hier neue Profile an.
 */
export function ProfilesStagePanel({ profiles: initial }: StagePanelProps) {
  const [profiles, setProfiles] = useState<Profile[]>(initial);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const me = useSyncExternalStore(noop, getMe, () => null);
  const reload = () =>
    listProfiles()
      .then((ps) => ps.length && setProfiles(ps))
      .catch(() => undefined);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Profile</h2>
        <button
          type="button"
          className="rounded-full bg-accent px-4 py-2 font-medium text-on-accent"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Schließen" : "＋ Profil anlegen / anmelden"}
        </button>
      </div>

      {open && (
        <Onboarding
          onDone={(p) => {
            setOpen(false);
            void reload();
            router.push(`/r/${encodeURIComponent(p.id)}`);
          }}
        />
      )}

      <ul className="flex flex-col gap-2">
        {profiles.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
            <a href={`/r/${encodeURIComponent(p.id)}`} className="font-medium underline-offset-4 hover:underline">
              {p.name}
            </a>
            <span className="text-sm text-muted">
              {p.language} · {p.needs.join(", ")} · {p.verbosity === "long" ? "ausführlich" : "kurz"}
              {p.voiceId ? " · eigene Stimme" : ""}
            </span>
            {me === p.id && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs">dieses Gerät</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

const noop = () => () => undefined;
