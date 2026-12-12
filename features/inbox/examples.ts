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
    label: "Kundenmail (EN, lang)",
    source: "mail",
    from: "Jonathan Pike · Northwind Outdoor Ltd.",
    text: `Subject: Order #48213 – delivery delay, please confirm by Friday

Dear team,

I hope this email finds you well. I am writing regarding our order #48213 (120 units of the Alpine 2 trekking tent), which was originally scheduled to arrive at our Manchester warehouse last Monday. Unfortunately, we have not yet received the shipment, and our tracking link has not been updated for several days.

As you may know, we have a large seasonal promotion starting next week, and these tents are a central part of it. Our marketing materials have already been printed and the campaign has been announced to our customers, so a further delay would put us in a rather difficult position.

Could you please check with your warehouse whether the goods can be dispatched by Thursday at the latest, so that they arrive before the weekend? If a full shipment is not possible, a partial delivery of at least 60 units would already help us a great deal.

I would be grateful if you could confirm by Friday noon whether this is possible, so that we can plan accordingly with our stores.

Thank you very much in advance for your help, and kind regards,

Jonathan Pike
Purchasing Manager, Northwind Outdoor Ltd.`,
  },
  {
    id: "call-supplier",
    label: "Anruf-Transkript (DE, kurz)",
    source: "call",
    from: "Anruf · Spedition Berger",
    text: `Ja hallo, hier ist die Petra von der Spedition Berger. Ähm, kurz wegen morgen: Unser LKW schafft es erst um halb zwei statt um zehn zu euch an die Rampe, der Fahrer steckt noch in Linz fest. Geht das bei euch auch am Nachmittag? Wär super, wenn mir wer bis heute fünf Bescheid gibt, sonst muss ich umplanen. Danke, ciao!`,
  },
];

/** Externer Absender: Profil-Ids des Teams werden nie als Absender benutzt. */
export const EXTERNAL_SENDER = "eingang-extern";
