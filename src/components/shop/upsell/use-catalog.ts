"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cart-store";

let cache: Product[] | null = null;
let inflight: Promise<Product[]> | null = null;

function loadCatalog(): Promise<Product[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch("/api/checkout/catalog")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d: { products?: Product[] }) => {
        cache = d.products ?? [];
        return cache;
      })
      .catch(() => {
        inflight = null;
        return [];
      });
  }
  return inflight;
}

/**
 * Catalogue disponible côté client (chargé une seule fois). Si `initial` est
 * fourni par un server component, il est utilisé directement.
 * Resynchronise au passage prix et stock du panier persisté.
 */
export function useCatalog(initial?: Product[]): Product[] {
  // Pas de cache au premier rendu : le serveur rend sans catalogue, le client doit faire pareil
  // à l'hydratation. Le cache est appliqué juste après, dans l'effet.
  const [products, setProducts] = useState<Product[]>(initial ?? []);
  const syncProducts = useCartStore((s) => s.syncProducts);

  useEffect(() => {
    let active = true;
    loadCatalog().then((list) => {
      if (!active || list.length === 0) return;
      syncProducts(list);
      if (!initial?.length) setProducts(list);
    });
    return () => {
      active = false;
    };
  }, [initial, syncProducts]);

  return products;
}
