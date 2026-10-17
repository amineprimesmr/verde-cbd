interface PageIntroProps {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
}

/** En-tête éditorial partagé par les pages de contenu (À propos, FAQ, Livraison). */
export function PageIntro({ eyebrow, title, children }: PageIntroProps) {
  return (
    <header className="container-x pb-12 pt-12 sm:pt-16 lg:pb-16 lg:pt-24">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-4 max-w-4xl font-display text-[2.5rem] leading-[1.04] text-foreground sm:text-6xl lg:text-7xl">
        {title}
      </h1>
      {children && (
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {children}
        </p>
      )}
    </header>
  );
}
