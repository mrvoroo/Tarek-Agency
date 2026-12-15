import { site } from "@/content/site";
export default function sitemap() { return [{ url: site.url }, { url: `${site.url}/impressum` }, { url: `${site.url}/datenschutz` }]; }
