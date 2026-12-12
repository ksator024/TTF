// Eingang · Beispiele für die Demo (fiktive Namen und Firmen).

export type Source = "mail" | "call";

export interface Example {
  id: string;
  label: string;
  source: Source;
  from: string;
  text: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "mail-delay",
    label: "Kundenmail (EN, lang, mehrere Empfänger)",
    source: "mail",
    from: "Jonathan Pike · Northwind Outdoor Ltd. → Lager, Vertrieb, Buchhaltung",
    text: `From: Jonathan Pike <j.pike@northwind-outdoor.example>
To: warehouse@, sales@, accounting@
Subject: RE: RE: FW: Order #48213 – delivery delay, please confirm by Friday

Dear all,

I hope this email finds you well and that you all had a lovely start into December. It was a pleasure meeting some of you at the trade fair in Munich last month – the coffee at your booth was excellent, by the way, and our team is still talking about the new rain-cover prototype.

I am writing regarding our order #48213 (120 units of the Alpine 2 trekking tent, colour "forest green"), which was originally scheduled to arrive at our Manchester warehouse last Monday. Unfortunately, we have not yet received the shipment, and the tracking link has not been updated for several days.

As you may know, we have a large seasonal promotion starting next week, and these tents are a central part of it. Our marketing materials have already been printed, so a further delay would put us in a rather difficult position.

Could you please check whether the goods can be dispatched by Thursday at the latest, so that they arrive before the weekend? If a full shipment is not possible, a partial delivery of at least 60 units would already help us a great deal.

I would be grateful if you could confirm by Friday noon whether this is possible.

Kind regards, and greetings to the whole team – looking forward to seeing you again next year!

Jonathan Pike
Purchasing Manager, Northwind Outdoor Ltd.
Unit 4, Riverside Park, Manchester M17 1AB
This e-mail and any attachments are confidential. If you are not the intended recipient, please notify the sender and delete this message. Please consider the environment before printing this e-mail.`,
  },
];

/** Externer Absender: Profil-Ids des Teams werden nie als Absender benutzt. */
export const EXTERNAL_SENDER = "eingang-extern";
