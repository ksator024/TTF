import type {
  ContextItem,
  Emotion,
  Intent,
  IntentKind,
  LanguageCode,
  LifeContext,
  MediumPreference,
  IntentOption,
  Need,
  Original,
  Profile,
  ReplyAnswer,
  ReplyIntent,
  Situation,
  Verbosity,
} from "@/core/contract";

/** DB-Zeilen (snake_case) ↔ Vertrag (camelCase). Schema: supabase/migrations. */

export interface ProfileRow {
  id: string;
  name: string;
  language: string;
  needs: Need[];
  verbosity: Verbosity;
  situation: Situation;
  voice_id: string | null;
  avatar: string | null;
  /** Ab Migration 0002; fehlt in älteren Datenbanken. */
  language_by_context?: Partial<Record<LifeContext, LanguageCode>> | null;
  medium_by_situation?: Partial<Record<Situation, MediumPreference>> | null;
  created_at: string;
}

export interface IntentRow {
  id: string;
  kind: IntentKind;
  topic: string;
  summary: string;
  deadline: string | null;
  context: ContextItem[];
  options: IntentOption[] | null;
  emotion: Emotion;
  original: Original;
  language: string;
  sender_id: string;
  recipient_ids: string[];
  is_fallback: boolean;
  created_at: string;
}

export interface ReplyRow {
  id: string;
  intent_id: string;
  from_id: string;
  answer: ReplyAnswer;
  option_id: string | null;
  counter_proposal: string | null;
  summary: string | null;
  emotion: Emotion | null;
  original: Original;
  created_at: string;
}

const opt = <T>(v: T | null): T | undefined => (v === null ? undefined : v);

export function profileFromRow(r: ProfileRow): Profile {
  return {
    id: r.id,
    name: r.name,
    language: r.language,
    needs: r.needs,
    verbosity: r.verbosity,
    situation: r.situation,
    voiceId: opt(r.voice_id),
    avatar: opt(r.avatar),
    languageByContext: r.language_by_context ?? undefined,
    mediumBySituation: r.medium_by_situation ?? undefined,
  };
}

export function profileToRow(p: Partial<Profile>): Partial<ProfileRow> {
  const row: Partial<ProfileRow> = {};
  if (p.id !== undefined) row.id = p.id;
  if (p.name !== undefined) row.name = p.name;
  if (p.language !== undefined) row.language = p.language;
  if (p.needs !== undefined) row.needs = p.needs;
  if (p.verbosity !== undefined) row.verbosity = p.verbosity;
  if (p.situation !== undefined) row.situation = p.situation;
  if (p.voiceId !== undefined) row.voice_id = p.voiceId;
  if (p.avatar !== undefined) row.avatar = p.avatar;
  // Nur gesetzt schreiben → ohne Migration 0002 bleiben Inserts ohne diese Felder gültig.
  if (p.languageByContext !== undefined) row.language_by_context = p.languageByContext;
  if (p.mediumBySituation !== undefined) row.medium_by_situation = p.mediumBySituation;
  return row;
}

export function intentFromRow(r: IntentRow): Intent {
  return {
    id: r.id,
    kind: r.kind,
    topic: r.topic,
    summary: r.summary,
    deadline: opt(r.deadline),
    context: r.context,
    options: opt(r.options),
    emotion: r.emotion,
    original: r.original,
    language: r.language,
    senderId: r.sender_id,
    recipientIds: r.recipient_ids,
    createdAt: r.created_at,
    isFallback: r.is_fallback || undefined,
  };
}

export function intentToRow(i: Partial<Intent>): Partial<IntentRow> {
  const row: Partial<IntentRow> = {};
  if (i.id !== undefined) row.id = i.id;
  if (i.kind !== undefined) row.kind = i.kind;
  if (i.topic !== undefined) row.topic = i.topic;
  if (i.summary !== undefined) row.summary = i.summary;
  if (i.deadline !== undefined) row.deadline = i.deadline;
  if (i.context !== undefined) row.context = i.context;
  if (i.options !== undefined) row.options = i.options;
  if (i.emotion !== undefined) row.emotion = i.emotion;
  if (i.original !== undefined) row.original = i.original;
  if (i.language !== undefined) row.language = i.language;
  if (i.senderId !== undefined) row.sender_id = i.senderId;
  if (i.recipientIds !== undefined) row.recipient_ids = i.recipientIds;
  if (i.isFallback !== undefined) row.is_fallback = i.isFallback;
  if (i.createdAt !== undefined) row.created_at = i.createdAt;
  return row;
}

export function replyFromRow(r: ReplyRow): ReplyIntent {
  return {
    id: r.id,
    intentId: r.intent_id,
    fromId: r.from_id,
    answer: r.answer,
    optionId: opt(r.option_id),
    counterProposal: opt(r.counter_proposal),
    summary: opt(r.summary),
    emotion: opt(r.emotion),
    original: r.original,
    createdAt: r.created_at,
  };
}

export function replyToRow(r: Partial<ReplyIntent>): Partial<ReplyRow> {
  const row: Partial<ReplyRow> = {};
  if (r.id !== undefined) row.id = r.id;
  if (r.intentId !== undefined) row.intent_id = r.intentId;
  if (r.fromId !== undefined) row.from_id = r.fromId;
  if (r.answer !== undefined) row.answer = r.answer;
  if (r.optionId !== undefined) row.option_id = r.optionId;
  if (r.counterProposal !== undefined) row.counter_proposal = r.counterProposal;
  if (r.summary !== undefined) row.summary = r.summary;
  if (r.emotion !== undefined) row.emotion = r.emotion;
  if (r.original !== undefined) row.original = r.original;
  if (r.createdAt !== undefined) row.created_at = r.createdAt;
  return row;
}
