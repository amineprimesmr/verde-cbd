"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OrderStatus } from "@/types";
import { setOrderStatus, shipOrder, type ActionResult } from "./actions";

export function OrderActions({
  orderId,
  status,
  paid,
}: {
  orderId: string;
  status: OrderStatus;
  paid: boolean;
}) {
  const [tracking, setTracking] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<ActionResult>) =>
    startTransition(async () => setResult(await fn()));

  const canShip = paid && (status === "paid" || status === "processing");

  return (
    <div className="space-y-3">
      {canShip && (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => shipOrder(orderId, tracking));
          }}
        >
          <Input
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            placeholder="N° de suivi Colissimo"
            aria-label="Numéro de suivi Colissimo"
            className="sm:max-w-xs"
            required
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Envoi…" : "Marquer comme expédiée"}
          </Button>
        </form>
      )}

      {status === "shipped" && (
        <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => setOrderStatus(orderId, "delivered"))}>
          Marquer comme livrée
        </Button>
      )}

      {paid && status !== "refunded" && status !== "cancelled" && (
        <details className="text-sm text-zinc-500">
          <summary className="cursor-pointer select-none">Autres actions</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (confirm("Marquer cette commande comme remboursée ? Le remboursement lui-même se fait dans Mollie."))
                  run(() => setOrderStatus(orderId, "refunded"));
              }}
            >
              Marquer comme remboursée
            </Button>
            <span className="text-xs">Le remboursement se fait dans Mollie, ce bouton met seulement la commande à jour.</span>
          </div>
        </details>
      )}

      {result && (
        <p className={`text-sm ${result.ok ? "text-emerald-700" : "text-red-600"}`}>{result.message}</p>
      )}
    </div>
  );
}
