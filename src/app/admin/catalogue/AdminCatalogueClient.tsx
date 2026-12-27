"use client";

import { useState } from "react";
import Link from "next/link";
import type { FormEvent } from "react";

type Product = {
  id: number;
  name: string;
  category: string;
  brand: string | null;
  partNumber: string | null;
  description: string | null;
  price: string;
  imageUrl: string | null;
  isReturnable: boolean;
};

type Props = {
  initialProducts: Product[];
  backHref: string;
};

const emptyForm = {
  name: "",
  category: "",
  brand: "",
  partNumber: "",
  description: "",
  price: "",
  imageUrl: "",
  isReturnable: true,
};

export default function AdminCatalogueClient({
  initialProducts,
  backHref,
}: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

  function formatPrice(value: string | number) {
    return Number(value).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value, type } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
  }

  function handleEdit(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      category: product.category,
      brand: product.brand || "",
      partNumber: product.partNumber || "",
      description: product.description || "",
      price: product.price,
      imageUrl: product.imageUrl || "",
      isReturnable: product.isReturnable,
    });

    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (editingId === null) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${editingId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            price: Number(form.price),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to update product.");
        return;
      }

      setProducts((prev) =>
        prev
          .map((product) =>
            product.id === editingId
              ? {
                  ...product,
                  ...form,
                  price: String(form.price),
                  brand: form.brand || null,
                  partNumber: form.partNumber || null,
                  description: form.description || null,
                  imageUrl: form.imageUrl || null,
                }
              : product
          )
          .sort((a, b) => a.name.localeCompare(b.name))
      );

      setEditingId(null);
      setForm(emptyForm);
      setMessage("Product updated successfully.");
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${product.name}"?`
    );

    if (!confirmed) return;

    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to deactivate product.");
        return;
      }

      setProducts((prev) =>
        prev.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) {
        cancelEdit();
      }

      setMessage("Product removed from catalogue successfully.");
    } catch {
      setMessage("Unable to connect to server.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-slate-950 px-6 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <h1 className="text-xl font-bold">
            MANOJ <span className="text-orange-500">AUTOMOBILES</span>
          </h1>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Back Button */}
        <Link
          href={backHref}
          className="text-sm font-semibold text-orange-600 hover:underline"
        >
          ← Back
        </Link>

        {/* Page Heading */}
        <div className="mt-6">
          <h2 className="text-3xl font-bold text-slate-900">
            Product Catalogue
          </h2>

          <p className="mt-2 text-slate-500">
            View and manage your available products.
          </p>
        </div>

        {/* Message */}
        {message && (
          <div className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
            {message}
          </div>
        )}

        {/* Edit Product Form */}
        {editingId !== null && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-slate-900">
                Edit Product
              </h3>

              <button
                type="button"
                onClick={cancelEdit}
                className="text-sm font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Product Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  minLength={2}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Category *
                </label>
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  minLength={2}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Brand
                </label>
                <input
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Part Number
                </label>
                <input
                  name="partNumber"
                  value={form.partNumber}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Price (₹) *
                </label>
                <input
                  name="price"
                  type="number"
                  value={form.price}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Image URL
                </label>
                <input
                  name="imageUrl"
                  type="url"
                  value={form.imageUrl}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                className={inputClass}
              />
            </div>

            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isReturnable"
                checked={form.isReturnable}
                onChange={handleChange}
                className="h-4 w-4 accent-orange-600"
              />
              This product is returnable
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Product Cards */}
        {products.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No products available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Add products or activate existing products from Manage Inventory.
            </p>

            <Link
              href="/admin/products"
              className="mt-5 inline-block rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Manage Inventory
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <article
                key={product.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-52 w-full bg-slate-100 object-cover"
                  />
                ) : (
                  <div className="flex h-52 items-center justify-center bg-slate-100 text-sm text-slate-400">
                    No product image
                  </div>
                )}

                <div className="p-5">
                  <h3 className="text-lg font-bold text-slate-900">
                    {product.name}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    {product.category}
                  </p>

                  {product.brand && (
                    <p className="mt-3 text-sm text-slate-700">
                      <span className="font-semibold">Brand:</span>{" "}
                      {product.brand}
                    </p>
                  )}

                  {product.partNumber && (
                    <p className="mt-1 text-sm text-slate-700">
                      <span className="font-semibold">Part No:</span>{" "}
                      {product.partNumber}
                    </p>
                  )}

                  {product.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-slate-500">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xl font-bold text-orange-600">
                      {formatPrice(product.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => handleEdit(product)}
                      className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      className="flex-1 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
