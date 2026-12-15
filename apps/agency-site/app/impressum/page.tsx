import type { Metadata } from "next";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `${site.impressum.title} | ${site.name}`, alternates: { canonical: "/impressum" } };
// Impressum is mandatory in Germany (§5 DDG) and must be reachable from every page in one click.
export default function Impressum() {
  return <main id="main" className="wrap max-w-3xl py-20"><a href="/" className="underline">Zurück zur Startseite</a><h1 className="mt-8 text-4xl">{site.impressum.title}</h1><address className="mt-6 text-lg not-italic">{site.impressum.lines.map((l) => <p key={l}>{l}</p>)}</address></main>;
}
