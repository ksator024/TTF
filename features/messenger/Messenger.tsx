"use client";
// messenger · Vollbild-App (#101): Handy = Liste → Chat, Desktop = Liste links, Chat rechts.
// Profil kommt aus `?als=<profil-id>` oder dem letzten gewählten Profil (kein Login, Demo).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/design/ui";
import { Avatar } from "./Bubbles";
import { ChatList, NewChatSheet, SituationSheet } from "./ChatList";
import { ChatView } from "./ChatView";
import { ModeBanner } from "./ModeBanner";
import { convKey, convName, conversations, isJury, JURY_KEY, SITUATION_TEXT, type Conversation } from "./model";
import { SEED_IDS } from "./seed";
import { useMessenger } from "./useMessenger";

const ME_KEY = "meant.me";

function Wordmark() {
  return (
    <span className="font-brand text-[40px] font-bold leading-none tracking-[-.02em]">
      meant
      <span aria-hidden="true" className="ml-0.5 inline-block h-[.22em] w-[.22em] rounded-full bg-accent" />
    </span>
  );
}

function WhoAmI({ api, onPick }: { api: ReturnType<typeof useMessenger>; onPick: (id: string) => void }) {
  const list = api.profiles.filter((p) => SEED_IDS.has(p.id));
  return (
    <main className="flex min-h-dvh w-full flex-col items-center bg-bg px-5 pb-10 pt-[18vh]">
      <Wordmark />
      <h1 className="mt-10 self-stretch text-center text-[17px] font-semibold md:mx-auto md:w-[400px]">Testprofil wählen</h1>
      <ul className="mt-4 w-full max-w-[400px] overflow-hidden rounded-[18px] border border-line bg-surface">
        {!api.loaded &&
          [0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3 border-b border-line px-3.5 py-3 last:border-b-0" aria-hidden="true">
              <span className="h-[42px] w-[42px] animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
              <span className="h-3 w-1/2 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
            </li>
          ))}
        {list.map((p) => (
          <li key={p.id} className="border-b border-line last:border-b-0">
            <button type="button" onClick={() => onPick(p.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-surface-2">
              <Avatar name={p.name} size={42} />
              <span className="flex flex-1 flex-col">
                <span className="text-[16px] font-semibold">{p.name}</span>
                <span className="text-[13px] text-muted">{SITUATION_TEXT[p.situation].label}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {api.error && <p className="mt-3 text-[13px] text-urgent">{api.error}</p>}
      <a href="/" className="mt-6 text-[15px] font-medium text-accent">
        Zur Startseite
      </a>
    </main>
  );
}

export function Messenger() {
  const [meId, setMeId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"situation" | "new" | null>(null);
  const [extra, setExtra] = useState<string[][]>([]);

  // Profil aus URL (?als=) oder localStorage – erst im Browser lesen.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("als");
    const id = fromUrl || localStorage.getItem(ME_KEY);
    if (fromUrl) localStorage.setItem(ME_KEY, fromUrl);
    setMeId(id);
    setReady(true);
  }, []);

  const api = useMessenger(meId);
  const { me, people } = api;

  const pick = useCallback((id: string | null) => {
    if (id) localStorage.setItem(ME_KEY, id);
    else localStorage.removeItem(ME_KEY);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("als", id);
    else url.searchParams.delete("als");
    window.history.replaceState(null, "", url);
    setActiveKey(null);
    setExtra([]);
    setMeId(id);
  }, []);

  const convs = useMemo<Conversation[]>(() => {
    if (!me) return [];
    const list = conversations(api.intents, api.replies, me.id, people);
    for (const members of extra) {
      const key = convKey(members);
      if (!list.some((c) => c.key === key)) {
        const ms = key === JURY_KEY ? members : key.split(",");
        list.unshift({ key, members: ms, name: convName(ms, me.id, people), isGroup: key === JURY_KEY || ms.length > 2 });
      }
    }
    return list;
  }, [api.intents, api.replies, me, people, extra]);

  const active = convs.find((c) => c.key === activeKey) ?? null;

  // Jury landet direkt im gemeinsamen Jury-Chat (einmal je Profil).
  const openedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!me || openedFor.current === me.id) return;
    openedFor.current = me.id;
    if (isJury(me.id)) setActiveKey(JURY_KEY);
  }, [me]);

  // Unbekanntes Profil in der URL → Auswahl zeigen.
  const unknown = ready && api.loaded && meId && !me;
  if (!ready || (meId && !api.loaded)) {
    return <main className="flex min-h-dvh w-full items-center justify-center bg-bg" aria-busy="true"><Wordmark /></main>;
  }
  if (!meId || unknown || !me) return <WhoAmI api={api} onPick={pick} />;

  return (
    <main className="flex h-dvh w-full overflow-hidden bg-bg text-ink">
      <ModeBanner key={me.id} situation={me.situation} needs={me.needs} />
      <div className={cx("h-full w-full flex-none md:block md:w-[380px] md:border-r md:border-line", active ? "hidden" : "block")}>
        <ChatList
          me={me}
          convs={convs}
          activeKey={activeKey}
          api={api}
          onOpen={setActiveKey}
          onNew={() => setSheet("new")}
          onSituation={() => setSheet("situation")}
          onSwitch={() => pick(null)}
        />
      </div>
      <div className={cx("h-full min-w-0 flex-1", active ? "flex" : "hidden md:flex")}>
        {active ? (
          <ChatView key={active.key} me={me} conv={active} api={api} onBack={() => setActiveKey(null)} />
        ) : (
          <div className="m-auto flex flex-col items-center gap-3 text-center">
            <Wordmark />
            <p className="text-[15px] text-muted">Wähle einen Chat.</p>
          </div>
        )}
      </div>
      {sheet === "situation" && (
        <SituationSheet
          me={me}
          onClose={() => setSheet(null)}
          onSaved={(p) => api.setProfiles((xs) => xs.map((x) => (x.id === p.id ? p : x)))}
        />
      )}
      {sheet === "new" && (
        <NewChatSheet
          me={me}
          api={api}
          onClose={() => setSheet(null)}
          onOpen={(members) => {
            setExtra((xs) => [...xs, members]);
            setActiveKey(convKey(members));
            setSheet(null);
          }}
        />
      )}
    </main>
  );
}

export default Messenger;
