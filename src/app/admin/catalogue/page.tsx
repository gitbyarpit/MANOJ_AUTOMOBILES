import { requireAdmin } from "@/lib/require-auth";
import { db } from "@/prisma/db";
import AdminCatalogueClient from "./AdminCatalogueClient";

interface AdminCataloguePageProps {
  searchParams: Promise<{
    category?: string;
  }>;
}

export default async function AdminCataloguePage({
  searchParams,
}: AdminCataloguePageProps) {
  await requireAdmin();

  const { category } = await searchParams;

  const allProducts = await db.orm.public.Product.where({}).all();

  const products = allProducts
    .filter((product) => {
      const isActive = product.isActive;

      const matchesCategory =
        !category || product.category === category;

      return isActive && matchesCategory;
    })
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      brand: product.brand,
      partNumber: product.partNumber,
      description: product.description,
      price: String(product.price),
      imageUrl: product.imageUrl,
      isReturnable: product.isReturnable,
    }));

  return (
  <AdminCatalogueClient
    initialProducts={products}
    backHref={category ? "/" : "/admin/dashboard"}
  />
);
}
