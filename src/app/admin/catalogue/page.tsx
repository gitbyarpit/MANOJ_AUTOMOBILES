import { requireAdmin } from "@/lib/require-auth";
import { db } from "@/prisma/db";
import AdminCatalogueClient from "./AdminCatalogueClient";

export default async function AdminCataloguePage() {
  await requireAdmin();

  const allProducts = await db.orm.public.Product.where({}).all();

  const products = allProducts
    .filter((product) => product.isActive)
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

  return <AdminCatalogueClient initialProducts={products} />;
}