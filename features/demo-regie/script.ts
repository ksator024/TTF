// demo-regie · Ablauf der Demo: drei Szenen mit vorbereiteter Nachricht, danach auf Knopfdruck die Schluss-Slide.
import type { Situation } from "@/core/contract";

export type Scene = { situation: Situation; label: string; waitForReply: boolean };

/** Reihenfolge der Szenen. Fabio (Empfänger) wird beim Wechsel auf `situation` gesetzt. */
export const SCENES: Scene[] = [
  { situation: "driving", label: "Car", waitForReply: false }, // Info – weiter, wenn das Memo fertig ist
  { situation: "meeting", label: "Meeting", waitForReply: true },
  { situation: "busy", label: "Workout", waitForReply: true },
];

/** Was Franz (Deutsch) einfügt und sendet – je Szene ein Text (Index wie SCENES). Fabio bekommt es auf Englisch. */
export const DEFAULT_SCRIPT: string[] = [
  "Guten Morgen Fabio! Ich hoffe, du bist gut in die Woche gestartet. Bei uns hat es heute früh total geschüttet, ich stand ewig im Stau, aber egal. Kurz zu den Sensorgehäusen aus Stuttgart, du erinnerst dich, das war die Sache mit den Dichtungen, über die wir in der Kantine so lange geredet haben. Jedenfalls: Sie haben den TÜV bestanden! Der Lieferant sagt, die Lieferung kommt am Donnerstag, 1.200 Stück, wie geplant. Du musst gar nichts machen, ist wirklich nur zur Info. Ach ja, und der Kaffeeautomat im zweiten Stock geht wieder. Schönen Tag dir!",
  "Hey Fabio, sorry, ich weiß, du sitzt gerade im Meeting, ich will dich auch gar nicht lange aufhalten. Die Bestellung bei Berger Präzisionsteile, die wir letzte Woche besprochen haben, liegt jetzt bei mir zur Freigabe. Ich habe das Angebot nochmal mit dem vom letzten Jahr verglichen, ist ungefähr gleich, minimal teurer wegen der Rohstoffpreise, aber das kennt man ja. Insgesamt sind es etwa 22.000 Euro. Der Einkauf hätte es gern heute noch raus, sonst rutschen wir in die nächste Woche. Also ganz kurz: Darf ich die Bestellung heute freigeben, ja oder nein? Danke dir und viel Erfolg noch!",
  "Fabio, eine Sache noch, bevor du aufs Rad steigst. Ich habe gehört, du fährst heute die große Runde über den Pass, Respekt! Der Lieferant hat gerade angerufen, sehr netter Mensch übrigens, wir haben ewig über Fußball geredet. Er bietet uns 5 % Rabatt, wenn wir 2.000 statt 1.200 Stück nehmen. Platz im Lager haben wir, das habe ich schon mit Lena geklärt. Das Angebot gilt aber nur bis heute Abend. Sollen wir die größere Menge nehmen? Ja oder nein reicht mir völlig.",
];

/**
 * Was Fabio „live“ tippt: drückt er im Eingabefeld beliebige Tasten, erscheint Zeile für Zeile dieser Text
 * (3 Zeichen pro Taste, Enter vervollständigt und sendet). Nach dem Senden kommt die nächste Zeile dran.
 */
export const FABIO_LINES: string[] = [
  "Thanks, great news! Thursday works.",
  "Sorry, still in a meeting.",
  "Great, let's do it!",
];

/** Schluss-Slide: Bild unter /public (später ablegen) oder per `?slide=<url>`. Fehlt es, kommt ein Platzhalter. */
export const SLIDE_SRC = "/demo-slide.png";
