import { site } from "@/content/site";
export default function sitemap() { return [{ url: site.url }, { url: `${site.url}/privacy` }]; }
