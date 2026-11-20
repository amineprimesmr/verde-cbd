import type { Metadata } from "next";
import {
  CategoryLanding,
  categoryMetadata,
  type CategorySearchParams,
} from "@/components/shop/category-landing";
import { getCategorySeo } from "@/lib/data/category-seo";

interface PageProps {
  searchParams: Promise<CategorySearchParams>;
}

const content = getCategorySeo("effets-puissants")!;

export function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  return categoryMetadata(content, searchParams);
}

export default function Page({ searchParams }: PageProps) {
  return <CategoryLanding content={content} searchParams={searchParams} />;
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
