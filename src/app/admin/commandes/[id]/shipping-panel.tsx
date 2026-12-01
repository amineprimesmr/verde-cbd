"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "../actions";
import { setOrderStatus, shipOrder } from "../actions";
import { refundOrder } from "../shipping-actions";

interface Props {
  orderId: string;
  status: string;
  paid: boolean;
  refundable: boolean;
}

export function ShippingPanel(p: Props) {
  const [tracking, setTracking] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => start(async () => setResult(await fn()));

  const toShip = p.paid && (p.status === "paid" || p.status === "processing");

  return (
    <div className="space-y-4">
      {toShip && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => shipOrder(p.orderId, tracking));
          }}
        >
          <p className="text-sm text-zinc-600">
            Déposez le colis à La Poste, puis saisissez le numéro de suivi (sur le reçu ou l&apos;étiquette Colissimo).
            Le client reçoit aussitôt un e-mail avec son lien de suivi.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              placeholder="N° de suivi, ex. 6A12345678901"
              className="sm:max-w-xs"
              required
            />
            <Button type="submit" disabled={pending}>
              {pending ? "Envoi…" : "Marquer comme expédiée"}
            </Button>
          </div>
        </form>
      )}

      {p.status === "paid" && (
        <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => setOrderStatus(p.orderId, "processing"))}>
          Passer en préparation
        </Button>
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
