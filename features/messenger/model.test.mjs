import test from "node:test";
import assert from "node:assert/strict";
import { replyText } from "./model.ts";

const deIntent = {
  id: "i-de",
  kind: "yes_no",
  topic: "Finanzpläne",
  summary: "Hast du die neuen Finanzpläne schon überprüft?",
  language: "de",
  context: [],
  emotion: { label: "neutral", intensity: 0 },
  original: { text: "Hast du die neuen Finanzpläne schon überprüft?", medium: "text", language: "de" },
  senderId: "m-tom",
  recipientIds: ["m-aiko"],
  createdAt: "2026-12-12T13:09:00Z",
};

const jaIntent = {
  ...deIntent,
  id: "i-ja",
  topic: "進行状況の確認",
  summary: "これでうまくいきますか？",
  language: "ja",
  original: { text: "これでうまくいきますか？", medium: "text", language: "ja" },
  senderId: "m-aiko",
  recipientIds: ["m-tom"],
};

test("yes/no button replies localize into the viewer's language (DE <-> JA <-> EN)", () => {
  const aikoYes = {
    id: "r-1",
    intentId: deIntent.id,
    fromId: "m-aiko",
    answer: "yes",
    original: { text: "はい", medium: "button", language: "ja" },
    createdAt: "2026-12-12T13:10:00Z",
  };
  assert.equal(replyText(aikoYes, deIntent, "de"), "Ja");
  assert.equal(replyText(aikoYes, deIntent, "ja"), "はい");
  assert.equal(replyText(aikoYes, deIntent, "en-GB"), "Yes");

  const tomYes = {
    id: "r-2",
    intentId: jaIntent.id,
    fromId: "m-tom",
    answer: "yes",
    original: { text: "Ja", medium: "button", language: "de" },
    createdAt: "2026-12-12T13:42:00Z",
  };
  assert.equal(replyText(tomYes, jaIntent, "ja"), "はい");
  assert.equal(replyText(tomYes, jaIntent, "de-AT"), "Ja");

  const aikoNo = {
    ...aikoYes,
    id: "r-3",
    answer: "no",
    original: { text: "いいえ", medium: "button", language: "ja" },
  };
  assert.equal(replyText(aikoNo, deIntent, "de"), "Nein");
  assert.equal(replyText(aikoNo, deIntent, "ja"), "いいえ");
});

test("free-text info replies show translated summary for sender and original text for same-language author", () => {
  const jaFreeReply = {
    id: "r-4",
    intentId: deIntent.id,
    fromId: "m-aiko",
    answer: "info",
    summary: "Ich prüfe das später.",
    original: { text: "あとで確認します。", medium: "text", language: "ja" },
    createdAt: "2026-12-12T13:15:00Z",
  };
  assert.equal(replyText(jaFreeReply, deIntent, "de"), "Ich prüfe das später.");
  assert.equal(replyText(jaFreeReply, deIntent, "ja"), "あとで確認します。");

  const deFreeReplyOnJa = {
    id: "r-5",
    intentId: jaIntent.id,
    fromId: "m-tom",
    answer: "info",
    summary: "後で確認します。",
    original: { text: "Schau ich mir später an.", medium: "text", language: "de" },
    createdAt: "2026-12-12T13:45:00Z",
  };
  assert.equal(replyText(deFreeReplyOnJa, jaIntent, "ja"), "後で確認します。");
  assert.equal(replyText(deFreeReplyOnJa, jaIntent, "de"), "Schau ich mir später an.");
});

test("choice and counter replies keep option label or localized button text and counter proposal", () => {
  const choiceIntent = {
    ...deIntent,
    kind: "choice",
    options: [
      { id: "o1", label: "Morgen" },
      { id: "o2", label: "Übermorgen" },
    ],
  };
  const choiceReply = {
    id: "r-6",
    intentId: choiceIntent.id,
    fromId: "m-aiko",
    answer: "choice",
    optionId: "o2",
    original: { text: "あさって", medium: "button", language: "ja" },
    createdAt: "2026-12-12T13:13:00Z",
  };
  assert.equal(replyText(choiceReply, choiceIntent, "de"), "Übermorgen");
  assert.equal(replyText(choiceReply, choiceIntent, "ja"), "あさって");

  const counterReply = {
    id: "r-7",
    intentId: deIntent.id,
    fromId: "m-aiko",
    answer: "counter",
    counterProposal: "Freitag 14:00",
    original: { text: "金曜日の14時はどう？", medium: "text", language: "ja" },
    createdAt: "2026-12-12T13:14:00Z",
  };
  assert.equal(replyText(counterReply, deIntent, "de"), "Lieber Freitag 14:00?");
  assert.equal(replyText(counterReply, deIntent, "ja"), "金曜日の14時はどう？");
});
