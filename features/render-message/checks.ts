import type { Intent } from "@/core/contract";

export function validDeadline(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const iso = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)$/;
  const date = iso.exec(value)?.[1];
  return !!date && Number.isFinite(Date.parse(value)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

export function distinct(labels: string[]) {
  return new Set(labels.map(s => s.trim().normalize("NFKC").toLowerCase())).size === labels.length;
}

const COUNT_WORDS: Record<string, string> = {
  zwei: "2", two: "2",
  drei: "3", three: "3",
  vier: "4", four: "4",
  fünf: "5", five: "5",
  sechs: "6", six: "6",
  sieben: "7", seven: "7",
  acht: "8", eight: "8",
  neun: "9", nine: "9",
  zehn: "10", ten: "10",
};

export function sameNumbers(source: string, result: string) {
  // Preserve time, decimals and sign as units, allowing locale decimal separators,
  // leading zero on clocks ("9:00" <-> "09:00"), "15 Uhr" <-> "15:00", ranges ("10-11"),
  // and small count words ("zwei Nächte" <-> "2 nights").
  const normalizeText = (s: string) =>
    s
      .replace(/(?<![:.,\d])([01]?\d|2[0-3])\s*時\s*([0-5]\d)\s*分?/g, (_, h: string, m: string) => `${h.padStart(2, "0")}:${m}`)
      .replace(/(?<![:.,\d])([01]?\d|2[0-3])\s*時(?!間)/g, (_, h: string) => `${h.padStart(2, "0")}:00`)
      .replace(/(?<![:.,\d])([01]?\d|2[0-3])h([0-5]\d)\b/gi, (_, h: string, m: string) => `${h.padStart(2, "0")}:${m}`)
      .replace(/(?<![:.,\d])([01]?\d|2[0-3])\s*Uhr\b/gi, (_, h: string) => `${h.padStart(2, "0")}:00`)
      .replace(/(?<!\d[.,])\b\d{1,3}(?:[.,]\d{3})+(?![.,]\d)/g, (m) => m.replace(/[.,]/g, ""))
      .replace(/\b(\d+)\s*(?:k|grand|thousand|tausend)\b/gi, (_, n: string) => String(Number(n) * 1000))
      .replace(/(\d)\s+(?:%|Prozent|percent)\b/gi, "$1%")
      .replace(/(\d)\s*%/g, "$1%")
      .replace(/\b(zwei|two|drei|three|vier|four|fünf|five|sechs|six|sieben|seven|acht|eight|neun|nine|zehn|ten)\b/gi,
        (w) => COUNT_WORDS[w.toLowerCase()] ?? w);
  const normalizeToken = (n: string) =>
    n.replace(/,/g, ".").replace("−", "-").replace(/^(\d):(\d\d)$/, "0$1:$2");
  const numbers = (s: string) => new Set(
    (normalizeText(s).match(/(?<![\d\p{Script=Latin}])[-−]?\d+(?:[:.,]\d+)*%?/gu) ?? []).map(normalizeToken),
  );
  const a = numbers(source);
  const b = numbers(result);
  return a.size === b.size && [...a].every(n => b.has(n));
}

// Conservative checks for common shifts in German and English. These are
// guardrails, not a proof of semantic equivalence.
const days = [
  /\b(montag|monday|mon)\b/i, /\b(dienstag|tuesday|tue)\b/i,
  /\b(mittwoch|wednesday|wed)\b/i, /\b(donnerstag|thursday|thu)\b/i,
  /\b(freitag|friday|fri)\b/i, /\b(samstag|saturday|sat)\b/i,
  /\b(sonntag|sunday|sun)\b/i,
];
const shortDays = ["mo", "di", "mi", "do", "fr", "sa", "so"];

function weekdays(text: string) {
  const found = new Set<number>();
  days.forEach((day, i) => { if (day.test(text)) found.add(i); });
  // "Do" and "So" are also English words. Count them only in compact timestamps.
  for (const match of text.matchAll(/\b(mo|di|mi|do|fr|sa|so)\.?\s+\d\d?:\d\d/gi)) {
    found.add(shortDays.indexOf(match[1].toLowerCase()));
  }
  return found;
}

const negated = /\b(nicht|nichts|kein(?:e|en|em|er|es)?|nie|not|nothing|cannot|never|no)\b|n['’]t\b/i;
const cancelled = /\b(abgesagt|entfällt|fällt .*aus|cancel(?:led|ed)|called off)\b/i;
const uncertain = /\b(vielleicht|eventuell|vermutlich|voraussichtlich|möglicherweise|könnte[n]?|maybe|perhaps|probably|possibly|likely|could|might|may|expected|tentative(?:ly)?)\b/i;

function appointments(text: string) {
  const slots = new Set<string>();
  const token = /\b(montag|monday|mon|dienstag|tuesday|tue|mittwoch|wednesday|wed|donnerstag|thursday|thu|freitag|friday|fri|samstag|saturday|sat|sonntag|sunday|sun)\b|\b(mo|di|mi|do|fr|sa|so)\.?(?=\s+(?:(?:um|ab|bis|gegen|spätestens|frühestens|bereits|schon)\s+)?\d\d?:\d\d)|\b(\d\d?:\d\d)\b/gi;
  for (const sentence of text.split(/[.!?]+/)) {
    const sentDays: number[] = [];
    const entries: Array<{ day?: number; clock?: string }> = [];
    for (const match of sentence.matchAll(token)) {
      if (match[1]) {
        const d = days.findIndex(r => r.test(match[1]));
        if (d >= 0) { sentDays.push(d); entries.push({ day: d }); }
      } else if (match[2]) {
        const d = shortDays.indexOf(match[2].toLowerCase());
        if (d >= 0) { sentDays.push(d); entries.push({ day: d }); }
      } else if (match[3]) {
        const clock = match[3].length === 4 ? "0" + match[3] : match[3];
        entries.push({ clock });
      }
    }
    const uniqueDays = new Set(sentDays);
    if (uniqueDays.size === 1) {
      const onlyDay = sentDays[0];
      for (const e of entries) if (e.clock) slots.add(onlyDay + "/" + e.clock);
    } else if (uniqueDays.size > 1) {
      let currentDay = -1;
      for (const e of entries) {
        if (e.day !== undefined) currentDay = e.day;
        else if (e.clock && currentDay >= 0) slots.add(currentDay + "/" + e.clock);
      }
    }
  }
  return slots;
}

function rooms(text: string) {
  return new Set([...text.matchAll(/\b(?:raum|room)\s*(\d+[a-z]?)\b/gi)].map(m => m[1].toLowerCase()));
}

const DE_WEEKDAYS = /\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/i;
const EN_WEEKDAYS = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
const DE_MARKERS = /\b(und|oder|nicht|bitte|kannst|falls|dass|wird|sind|haben|über|für|spätestens|gleichmäßig|einkauf|abreise|werkstatt|wäre|könntest|möchtest|übernachtung|getränke|offenen|punkte|mitkommen|zurück|abholen)\b/gi;
const EN_MARKERS = /\b(the|and|please|would|could|should|whether|about|from|with|until|split|bring|weekend|drinks|nights|leave|home|back|weather|pick|ready)\b/gi;

export function wrongTargetLanguage(sourceLang: string, targetLang: string, text: string): boolean {
  const src = sourceLang.split("-")[0].toLowerCase();
  const dst = targetLang.split("-")[0].toLowerCase();
  if (src === dst) return false;
  const hasKana = /[\u3040-\u30ff]/.test(text);
  const hasJa = /[\u3040-\u30ff\u4e00-\u9faf]/.test(text);
  if (src === "ja" && dst !== "ja" && hasKana) return true;
  if (dst === "ja" && src !== "ja" && !hasJa) return true;
  if (src === "de" && DE_WEEKDAYS.test(text)) return true;
  if (src === "en" && EN_WEEKDAYS.test(text)) return true;
  if (!((src === "de" && dst === "en") || (src === "en" && dst === "de"))) return false;
  const deHits = (text.match(DE_MARKERS) ?? []).length;
  const enHits = (text.match(EN_MARKERS) ?? []).length;
  if (dst === "en") {
    return (deHits >= 2 && enHits === 0) || (deHits >= 3 && deHits > enHits);
  }
  return (enHits >= 2 && deHits === 0) || (enHits >= 3 && enHits > deHits);
}

// Reject an invented narrator, not a genuine reference to another person.
const perspective = {
  de: { first: /\b(?:ich|wir)\b/i, narrator: /\b(?:die Person|der Absender|die Absenderin|der Sprecher|die Sprecherin)\b/i },
  en: { first: /\b(?:I|we)\b/i, narrator: /\bthe (?:person|sender|speaker)\b/i },
};

function inventedNarrator(original: string, text: string, src: string, dst: string) {
  if ((src !== "de" && src !== "en") || (dst !== "de" && dst !== "en")) return false;
  const source = perspective[src];
  const target = perspective[dst];
  return source.first.test(original) && !source.narrator.test(original) &&
    target.narrator.test(text) && !target.first.test(text);
}

export function consistent(intent: Intent, text: string, target: string) {
  if (wrongTargetLanguage(intent.language, target, text)) return false;
  const src = intent.language.split("-")[0].toLowerCase();
  const dst = target.split("-")[0].toLowerCase();
  if (inventedNarrator(intent.original.text, text, src, dst)) return false;
  if (src !== dst) {
    const normalizedText = text.trim().toLowerCase();
    if (normalizedText === intent.original.text.trim().toLowerCase()) return false;
    const isNonLatinSrc = /^(ja|zh|ko|ar|ru|uk|el|he|hi)$/.test(src);
    const summaryHasNonLatin = /[\u0370-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7af]/.test(intent.summary);
    if (normalizedText === intent.summary.trim().toLowerCase() && (!isNonLatinSrc || summaryHasNonLatin)) {
      return false;
    }
  }
  const facts = [intent.summary, ...intent.context.map(c => c.value)].join(" ");
  if (!sameNumbers(intent.topic + " " + facts, text)) return false;
  const supported = /^(de|en)(-|$)/i;
  if (!supported.test(intent.language) || !supported.test(target)) return true;
  const expected = weekdays(facts);
  const actual = weekdays(text);
  if (expected.size !== actual.size || [...expected].some(d => !actual.has(d))) return false;
  const actualRooms = rooms(text);
  if ([...rooms(facts)].some(room => !actualRooms.has(room))) return false;
  if (expected.size > 1) {
    const slots = appointments(text);
    if ([...appointments(facts)].some(slot => !slots.has(slot))) return false;
  }
  if (cancelled.test(facts) && !cancelled.test(text) && !negated.test(text)) return false;
  if (!cancelled.test(facts) && cancelled.test(text) && !negated.test(facts)) return false;
  const factsNeg = negated.test(facts) || cancelled.test(facts);
  const textNeg = negated.test(text) || cancelled.test(text);
  if (factsNeg && !textNeg) return false;
  if (intent.context.length <= 3 && !factsNeg && textNeg) return false;
  // Do not infer uncertainty from English requests such as "Could you ...?".
  if (intent.kind === "info" && uncertain.test(intent.summary) && !uncertain.test(text)) return false;
  return true;
}
