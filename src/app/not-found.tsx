import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow">Erreur 404</p>
      <h1 className="mt-4 font-display text-4xl text-foreground sm:text-6xl">
        Cette page s&apos;est égarée.
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        Le lien est peut-être ancien ou le produit n&apos;est plus disponible.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/boutique"
          className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground hover:bg-primary-light"
        >
          Voir la boutique
        </Link>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full border border-foreground/20 px-7 text-sm font-medium text-foreground hover:border-foreground"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </section>
  );
}
