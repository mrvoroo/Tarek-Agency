import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `${site.privacy.title} | ${site.name}`, alternates: { canonical: "/datenschutz" }, robots: { index: false } };
export default function Datenschutz() {
  return <main id="main" className="wrap max-w-3xl py-20"><Link href="/" className="underline">Zurück zur Startseite</Link><h1 className="mt-8 text-4xl">{site.privacy.title}</h1>{site.privacy.body.map((p) => <p key={p} className="mt-5 text-lg">{p}</p>)}</main>;
}
