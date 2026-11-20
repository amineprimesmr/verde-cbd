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
