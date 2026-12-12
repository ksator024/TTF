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

export function sameNumbers(source: string, result: string) {
  // Preserve time, decimals and sign as units, allowing locale decimal separators,
  // leading zero on clocks ("9:00" <-> "09:00"), "15 Uhr" <-> "15:00", and ranges ("10-11").
  const normalizeText = (s: string) =>
    s.replace(/(?<![:.,\d])([01]?\d|2[0-3])\s*Uhr\b/gi, (_, h: string) => `${h.padStart(2, "0")}:00`);
  const normalizeToken = (n: string) =>
    n.replace(/,/g, ".").replace("−", "-").replace(/^(\d):(\d\d)$/, "0$1:$2");
  const numbers = (s: string) => new Set(
    (normalizeText(s).match(/(?<![\d\p{L}])[-−]?\d+(?:[:.,]\d+)*%?/gu) ?? []).map(normalizeToken),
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

const negated = /\b(nicht|kein(?:e|en|em|er|es)?|nie|not|cannot|never|no)\b|n['’]t\b/i;
const cancelled = /\b(abgesagt|entfällt|fällt .*aus|cancel(?:led|ed)|called off)\b/i;
const uncertain = /\b(vielleicht|eventuell|vermutlich|voraussichtlich|möglicherweise|könnte[n]?|maybe|perhaps|probably|possibly|likely|could|might|may|expected|tentative(?:ly)?)\b/i;

function appointments(text: string) {
  const slots = new Set<string>();
  for (const match of text.matchAll(/\b([a-z]+)\.?[,]?\s+(?:(?:um|at)\s+)?(\d\d?:\d\d)\b/gi)) {
    const day = days.findIndex(d => d.test(match[1]));
    const index = day < 0 ? shortDays.indexOf(match[1].toLowerCase()) : day;
    const clock = match[2].length === 4 ? "0" + match[2] : match[2];
    if (index >= 0) slots.add(index + "/" + clock);
  }
  return slots;
}

function rooms(text: string) {
  return new Set([...text.matchAll(/\b(?:raum|room)\s*(\d+[a-z]?)\b/gi)].map(m => m[1].toLowerCase()));
}

export function consistent(intent: Intent, text: string, target: string) {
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
  if ((negated.test(facts) || cancelled.test(facts)) !== (negated.test(text) || cancelled.test(text))) return false;
  // Do not infer uncertainty from English requests such as "Could you ...?".
  if (intent.kind === "info" && uncertain.test(intent.summary) && !uncertain.test(text)) return false;
  return true;
}
