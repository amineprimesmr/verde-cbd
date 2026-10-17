"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow">Un imprévu</p>
      <h1 className="mt-4 font-display text-4xl text-foreground sm:text-5xl">
        Quelque chose s&apos;est mal passé.
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        Le chargement de la page a échoué. Vous pouvez réessayer ou revenir à la boutique.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground hover:bg-primary-light"
        >
          Réessayer
        </button>
        <Link
          href="/boutique"
          className="inline-flex h-12 items-center justify-center rounded-full border border-foreground/20 px-7 text-sm font-medium text-foreground hover:border-foreground"
        >
          Voir la boutique
        </Link>
      </div>
    </section>
  );
}
