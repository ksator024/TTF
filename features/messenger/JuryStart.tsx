"use client";
// messenger · Schnellstart für die Jury: Name eingeben, Medium wählen, direkt im gemeinsamen Jury-Chat landen.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Need, Profile } from "@/core/contract";
import { getProfile, upsertProfiles } from "@/core/data";
import { Segmented } from "./ChatList";
import { isJury } from "./model";
import { writeSendMedium, type SendMedium } from "./sendMedium";

const ME_KEY = "meant.me";

const RECEIVE: { id: Need; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "audio", label: "Sprache" },
  { id: "visual", label: "Karte" },
];
const SEND: { id: SendMedium; label: string }[] = [
  { id: "text", label: "Tippen" },
  { id: "speech", label: "Sprache" },
];

const slug = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "jury";

type Lang = "de" | "en";
const LANG: { id: Lang; label: string }[] = [
  { id: "de", label: "Deutsch" },
  { id: "en", label: "English" },
];

export function JuryStart() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [receive, setReceive] = useState<Need>("text");
  const [send, setSend] = useState<SendMedium>("text");
  const [lang, setLang] = useState<Lang>("de");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [known, setKnown] = useState<Profile | null>(null);

  // Schon als Jury auf diesem Gerät? Dann „Weiter als …“ anbieten.
  useEffect(() => {
    const id = localStorage.getItem(ME_KEY);
    if (id && isJury(id)) getProfile(id).then(setKnown).catch(() => setKnown(null));
  }, []);

  const open = (id: string) => {
    localStorage.setItem(ME_KEY, id);
    router.push(`/app?als=${encodeURIComponent(id)}`);
  };

  async function start() {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    setError(null);
    const id = `j-${slug(n)}-${crypto.randomUUID().slice(0, 4)}`;
    const needs: Need[] = [receive, ...RECEIVE.map((r) => r.id).filter((x) => x !== receive)];
    try {
      await upsertProfiles([{ id, name: n, language: lang, needs, verbosity: "short", situation: "default" }]);
      writeSendMedium(id, send);
      open(id);
    } catch (e) {
      console.warn("[jury] Profil nicht gespeichert", e);
      setError("Das hat nicht geklappt. Bitte nochmal versuchen.");
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void start();
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Schnellstart für die Jury</h2>
        <p className="text-muted">Name eingeben und direkt im gemeinsamen Jury-Chat schreiben.</p>
      </div>
      {known && (
        <button type="button" onClick={() => open(known.id)} className="self-start rounded-full border border-line px-4 py-2 text-[15px]">
          Weiter als {known.name}
        </button>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted">Dein Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="z. B. Anna"
          maxLength={40}
          autoComplete="given-name"
          className="rounded-xl border border-line bg-bg px-4 py-3 text-[16px]"
        />
      </label>
      <Segmented label="Sprache" options={LANG} value={lang} onPick={setLang} />
      <Segmented label="Empfangen" options={RECEIVE} value={receive} onPick={setReceive} />
      <Segmented label="Senden" options={SEND} value={send} onPick={setSend} />
      <button
        type="submit"
        disabled={!name.trim() || busy}
        className="h-14 rounded-full bg-accent text-lg font-semibold text-on-accent disabled:opacity-40"
      >
        {busy ? "Einen Moment …" : "Zum Jury-Chat"}
      </button>
      <p className="text-[13px] text-muted">Modus: Normal. Empfangen und Senden lassen sich im Chat jederzeit ändern.</p>
      {error && <p role="alert" className="text-urgent">{error}</p>}
    </form>
  );
}
