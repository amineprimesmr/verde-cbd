"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "../actions";
import { setOrderStatus, shipOrder } from "../actions";
import { cancelLabel, createLabel, refreshShipment, refundOrder } from "../shipping-actions";

interface Props {
  orderId: string;
  status: string;
  paid: boolean;
  refundable: boolean;
  boxtalReady: boolean;
  testMode: boolean;
  offers: { code: string; label: string }[];
  defaultWeight: number;
  hasLabel: boolean;
  labelUrl: string | null;
}

export function ShippingPanel(p: Props) {
  const [offer, setOffer] = useState(p.offers[0]?.code ?? "");
  const [weight, setWeight] = useState(String(p.defaultWeight).replace(".", ","));
  const [tracking, setTracking] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => start(async () => setResult(await fn()));

  const canLabel = p.paid && !p.hasLabel && (p.status === "paid" || p.status === "processing");

  return (
    <div className="space-y-4">
      {canLabel && p.boxtalReady && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => createLabel(p.orderId, offer, Number(weight.replace(",", "."))));
          }}
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <label className="text-sm">
              <span className="mb-1 block text-zinc-600">Transporteur</span>
              <select
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm"
              >
                {p.offers.map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-zinc-600">Poids (kg)</span>
              <Input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" required />
            </label>
          </div>
          <Button type="submit" disabled={pending || !offer} className="w-full sm:w-auto">
            {pending ? "Création…" : "Créer l'étiquette d'envoi"}
          </Button>
          <p className="text-xs text-zinc-500">
            Colis de 22 × 16 × 8 cm. {p.testMode && "Mode test Boxtal : étiquette factice, rien n'est facturé."}
          </p>
        </form>
      )}

      {canLabel && !p.boxtalReady && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Boxtal n&apos;est pas encore relié : l&apos;étiquette automatique arrive bientôt.
        </p>
      )}

      {canLabel && (
        <details className="text-sm text-zinc-600">
          <summary className="cursor-pointer select-none">Colis envoyé autrement (au guichet) : saisir le suivi</summary>
          <form
            className="mt-2 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => shipOrder(p.orderId, tracking));
            }}
          >
            <Input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="N° de suivi" className="sm:max-w-xs" required />
            <Button type="submit" variant="outline" disabled={pending}>Marquer comme expédiée</Button>
          </form>
        </details>
      )}

      {p.hasLabel && (
        <div className="flex flex-wrap gap-2">
          {p.labelUrl ? (
            <a
              href={p.labelUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Imprimer l&apos;étiquette
            </a>
          ) : (
            <span className="inline-flex h-10 items-center text-sm text-zinc-500">Étiquette en préparation…</span>
          )}
          <Button variant="outline" disabled={pending} onClick={() => run(() => refreshShipment(p.orderId))}>
            Actualiser le suivi
          </Button>
          {(p.status === "paid" || p.status === "processing") && (
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                if (confirm("Annuler cette étiquette ? À faire seulement si le colis n'a pas été déposé."))
                  run(() => cancelLabel(p.orderId));
              }}
            >
              Annuler l&apos;étiquette
            </Button>
          )}
        </div>
      )}

      {p.status === "shipped" && (
        <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => setOrderStatus(p.orderId, "delivered"))}>
          Marquer comme livrée
        </Button>
      )}

      {p.refundable && (
        <details className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
          <summary className="cursor-pointer select-none text-zinc-700">Rembourser ou annuler</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (confirm("Rembourser le client du montant total ? Cette action est définitive."))
                  run(() => refundOrder(p.orderId));
              }}
            >
              Rembourser le client
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (confirm("Marquer comme remboursée sans rembourser depuis le site (déjà fait ailleurs) ?"))
                  run(() => setOrderStatus(p.orderId, "refunded"));
              }}
            >
              Marquer comme remboursée
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (confirm("Annuler la commande ?")) run(() => setOrderStatus(p.orderId, "cancelled"));
              }}
            >
              Annuler la commande
            </Button>
          </div>
        </details>
      )}

      {result && <p className={`text-sm ${result.ok ? "text-emerald-700" : "text-red-600"}`}>{result.message}</p>}
    </div>
  );
}
