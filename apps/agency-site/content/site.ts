// The agency's own site. Every claim must be true today: no clients yet, so we sell the process, not results.
// TODO(Tarek): final agency name, domain, Impressum data and checked Datenschutz text.
export const site = {
  name: "Agenturname",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  locale: "de_DE",
  title: "Websites und Anzeigen für lokale Betriebe | Agenturname",
  description: "Landingpages und Online-Marketing für lokale Betriebe: schnell gebaut, rechtlich sauber, mit klaren Zahlen statt Versprechen.",
  whatsapp: "", // international digits only, e.g. 49171XXXXXXX. Empty hides every WhatsApp button.
  whatsappText: "Guten Tag, ich interessiere mich für eine neue Website.",
  nav: [
    { href: "#how", label: "Ablauf" },
    { href: "#measure", label: "Transparenz" },
    { href: "#faq", label: "Fragen" },
  ],
  hero: {
    title: "Gute Arbeit verdient",
    accent: "mehr Anfragen.",
    text: "Wir bauen Landingpages und lokale Anzeigen, die aus Besuchern Anfragen machen. Schnell, DSGVO-konform und mit Zahlen, die Sie selbst prüfen können.",
    cta: "Kostenloses Erstgespräch",
    note: "20 Minuten, unverbindlich. Danach entscheiden Sie.",
  },
  pain: {
    title: "Wenn das bei Ihnen passiert, liegt es selten an Ihrer Arbeit",
    items: [
      { title: "Die Website ist von gestern", text: "Langsam am Handy, kein klares Angebot, kein einfacher Weg zur Anfrage." },
      { title: "Anzeigen ohne Ergebnis", text: "Sie zahlen jeden Monat und wissen nicht, was zurückkommt." },
      { title: "Angst vor Abmahnungen", text: "Impressum, Cookies, Schriftarten: niemand hat es je geprüft." },
    ],
  },
  how: {
    title: "Drei Schritte, und Sie behalten den Überblick",
    steps: [
      { title: "Verstehen", text: "Im Erstgespräch klären wir Ihre Kunden, Ihr Angebot und Ihr Ziel." },
      { title: "Bauen", text: "Wir erstellen Seite und Anzeigen. Jede Version wird von einem Menschen geprüft, bevor Sie sie sehen." },
      { title: "Messen", text: "Sie sehen jede Woche, wie viele Anfragen kommen und was eine Anfrage kostet." },
    ],
  },
  measure: {
    title: "Glauben Sie uns nicht. Prüfen Sie selbst.",
    text: "Drei Zahlen, die Sie jederzeit einsehen können:",
    items: ["Anfragen pro Woche", "Kosten pro Anfrage", "Ladezeit Ihrer Seite am Handy"],
  },
  proof: [] as { quote: string; name: string; role: string }[], // hidden until we have real, permitted results
  faq: {
    title: "Fragen vor dem Gespräch",
    items: [
      { q: "Was kostet eine Landingpage?", a: "Das hängt vom Umfang ab. Sie erhalten nach dem Erstgespräch ein festes Angebot, bevor irgendetwas beginnt." },
      { q: "Wie schnell ist die Seite fertig?", a: "Den Termin legen wir im Angebot fest und halten ihn. Wir nennen keine Fristen, die wir nicht einhalten können." },
      { q: "Nutzen Sie KI?", a: "Ja, für Entwürfe und Prüfungen. Jede Seite und jede Anzeige wird von einem Menschen kontrolliert und erst nach Ihrer Freigabe veröffentlicht." },
      { q: "Ist das rechtlich sauber?", a: "Wir achten auf Impressum, Datenschutz, lokale Schriftarten und Cookie-Einwilligung. Die rechtlichen Texte stimmen wir mit Ihnen ab." },
    ],
  },
  form: {
    title: "Erstgespräch anfragen",
    text: "Hinterlassen Sie Telefonnummer oder E-Mail. Wir melden uns und finden einen Termin.",
    question: "Was brauchen Sie am meisten?",
    options: ["Eine neue Website oder Landingpage", "Mehr Anfragen über Anzeigen", "Beides", "Ich bin mir noch nicht sicher"],
    submit: "Gespräch anfragen",
    consent: "Ich bin einverstanden, dass Sie mich zu meiner Anfrage kontaktieren.",
    successTitle: "Danke, Ihre Anfrage ist angekommen",
    successText: "Wir melden uns über die angegebene Nummer oder E-Mail.",
  },
  impressum: {
    title: "Impressum",
    lines: ["Agenturname", "Inhaber: [Name]", "[Straße Nr.]", "[PLZ Ort]", "Telefon: [Nummer]", "E-Mail: [Adresse]", "USt-IdNr.: [falls vorhanden]"],
  },
  privacy: {
    title: "Datenschutzerklärung",
    body: [
      "Platzhalter: Diese Seite wird vor der Veröffentlichung durch eine geprüfte Datenschutzerklärung ersetzt.",
      "Wir verarbeiten Name, Telefon oder E-Mail und Ihr Anliegen aus dem Formular, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b DSGVO).",
      "Schriftarten werden lokal geladen. Ohne Ihre Einwilligung werden keine Analyse- oder Werbe-Cookies gesetzt.",
    ],
  },
};
export const waLink = site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}` : "";
