import { serializeJsonLd } from "@/lib/seo";

type Json = Record<string, unknown>;

/** Données structurées rendues côté serveur, dans le HTML initial. */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
