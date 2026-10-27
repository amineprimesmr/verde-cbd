import { HeroBanner } from "@/components/home/hero-banner";

export const metadata = {
  title: "Aperçu des bannières",
  robots: { index: false, follow: false },
};

const OPTIONS = Array.from({ length: 5 }, (_, i) => i + 1);

/** Page de choix : chaque bannière candidate affichée dans le vrai hero du site. */
export default function BannieresPage() {
  return (
    <div>
      {OPTIONS.map((n) => (
        <div key={n} id={`banniere-${n}`} className="relative">
          <span className="absolute left-4 top-4 z-10 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-foreground shadow">
            Bannière {n}
          </span>
          <HeroBanner src={`/images/hero/options/${n}.jpg?v=7`} mobileSrc={`/images/hero/options/${n}-mobile.jpg?v=7`} />
        </div>
      ))}
    </div>
  );
}
