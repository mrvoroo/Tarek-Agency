// The whole page is edited here. Every claim must be true today: leave `proof` empty until there are real, permitted results.
// Example content: a local trade business (Handwerk). Replace every line for the real client.
export const site = {
  name: "Firmenname",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  locale: "de_DE",
  title: "Heizung & Sanitär in Ihrer Region | Firmenname",
  description: "Schnelle Termine für Heizung und Sanitär in Ihrer Region. Festpreis-Angebot nach kurzem Gespräch.",
  whatsapp: "", // international digits only, e.g. 49171XXXXXXX. Empty hides every WhatsApp button.
  whatsappText: "Guten Tag, ich habe eine Frage zu Ihrem Angebot.",
  nav: [
    { href: "#how", label: "Ablauf" },
    { href: "#measure", label: "Transparenz" },
    { href: "#faq", label: "Fragen" },
  ],
  hero: {
    title: "Heizung kaputt?",
    accent: "Wir sind schnell bei Ihnen.",
    text: "Termin in wenigen Tagen, klares Angebot vor Arbeitsbeginn, saubere Arbeit in Ihrer Region.",
    cta: "Rückruf anfordern",
    note: "Unverbindlich. Sie entscheiden nach dem Gespräch.",
  },
  pain: {
    title: "Kennen Sie das?",
    items: [
      { title: "Niemand geht ran", text: "Sie rufen drei Betriebe an und warten tagelang auf Rückmeldung." },
      { title: "Unklare Kosten", text: "Am Ende ist die Rechnung höher als gedacht." },
      { title: "Termin in Wochen", text: "Dabei brauchen Sie die Lösung jetzt." },
    ],
  },
  how: {
    title: "So einfach geht's",
    steps: [
      { title: "Anfrage senden", text: "Kurz beschreiben, was los ist. Dauert eine Minute." },
      { title: "Rückruf erhalten", text: "Wir melden uns und klären Termin und Kosten." },
      { title: "Problem gelöst", text: "Wir kommen zum vereinbarten Termin und erledigen den Auftrag." },
    ],
  },
  measure: {
    title: "Darauf können Sie sich verlassen",
    text: "Drei Dinge, die Sie selbst prüfen können:",
    items: ["Angebot vor Arbeitsbeginn", "Fester Ansprechpartner", "Rechnung wie vereinbart"],
  },
  proof: [] as { quote: string; name: string; role: string }[], // section is hidden while empty
  faq: {
    title: "Häufige Fragen",
    items: [
      { q: "Was kostet das?", a: "Das hängt vom Auftrag ab. Sie erhalten vorher ein klares Angebot." },
      { q: "Wie schnell kommen Sie?", a: "Das klären wir im Rückruf. Wir nennen nur Termine, die wir halten können." },
      { q: "In welchen Orten arbeiten Sie?", a: "In der Stadt und im Umkreis. Fragen Sie einfach nach." },
    ],
  },
  form: {
    title: "Rückruf anfordern",
    text: "Hinterlassen Sie Ihre Nummer oder E-Mail. Wir melden uns zeitnah.",
    question: "Worum geht es?",
    options: ["Heizung", "Sanitär / Bad", "Etwas anderes"],
    submit: "Anfrage senden",
    consent: "Ich bin einverstanden, dass Sie mich zu meiner Anfrage kontaktieren.",
    successTitle: "Danke, Ihre Anfrage ist angekommen",
    successText: "Wir melden uns über die angegebene Nummer oder E-Mail.",
  },
  // Legal pages: Tarek supplies the real data; generate the final texts with eRecht24 or a lawyer before launch.
  impressum: {
    title: "Impressum",
    lines: ["Firmenname", "Inhaber: [Name]", "[Straße Nr.]", "[PLZ Ort]", "Telefon: [Nummer]", "E-Mail: [Adresse]", "USt-IdNr.: [falls vorhanden]"],
  },
  privacy: {
    title: "Datenschutzerklärung",
    body: [
      "Platzhalter: Diese Seite muss vor der Veröffentlichung durch eine geprüfte Datenschutzerklärung ersetzt werden (z. B. eRecht24).",
      "Wir verarbeiten Name, Telefon oder E-Mail und Ihr Anliegen aus dem Formular, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b DSGVO).",
      "Schriftarten werden lokal geladen. Es werden ohne Ihre Einwilligung keine Analyse- oder Werbe-Cookies gesetzt.",
    ],
  },
};
export const waLink = site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}` : "";
