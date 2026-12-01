export const metadata = { title: "Export comptable" };

function monthStart(offset: number) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 10);
}

export default function ExportPage() {
  const months = [0, -1, -2].map((m) => {
    const from = monthStart(m);
    const to = monthStart(m + 1);
    const label = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(from));
    return { from, to, label };
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">Export comptable</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Fichier des ventes à ouvrir dans Excel ou à envoyer au comptable : une ligne par commande payée ou remboursée.
      </p>
      <div className="mt-6 space-y-3">
        {months.map((m) => (
          <a
            key={m.from}
            href={`/admin/export/csv?from=${m.from}&to=${m.to}`}
            className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-5 py-4 hover:border-emerald-700"
          >
            <span className="font-medium capitalize">{m.label}</span>
            <span className="text-sm text-emerald-700">Télécharger</span>
          </a>
        ))}
        <a
          href="/admin/export/csv"
          className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-5 py-4 hover:border-emerald-700"
        >
          <span className="font-medium">Tout depuis l&apos;ouverture</span>
          <span className="text-sm text-emerald-700">Télécharger</span>
        </a>
      </div>
    </div>
  );
}
