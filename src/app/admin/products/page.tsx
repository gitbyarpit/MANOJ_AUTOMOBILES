
"use client";

import { useCallback, useEffect, useState } from "react";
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

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const fetchProducts = useCallback(async () => {
    setFetching(true);

    try {
      const response = await fetch("/api/admin/products", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to load products.");
        return;
      }

      setProducts(data.products);
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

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
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products",
        {
          method: editingId ? "PUT" : "POST",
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
        setMessage(data.message || "Unable to save product.");
        return;
      }

      setMessage(
        editingId
          ? "Product updated successfully."
          : "Product added successfully."
      );

      setEditingId(null);
      setForm(emptyForm);

      await fetchProducts();
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeactivate(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${product.name}"?`
    );

    if (!confirmed) return;

    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to deactivate product.");
        return;
      }

      setMessage("Product deactivated successfully.");
      await fetchProducts();
    } catch {
      setMessage("Unable to connect to server.");
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="flex items-center justify-between bg-slate-950 px-8 py-5 text-white">
        <h1 className="text-xl font-bold">
          MANOJ <span className="text-orange-500">AUTOMOBILES</span>
        </h1>
      </nav>
      
      
      <div className="mx-auto max-w-6xl px-6 py-10">

        <Link
    href="/admin/dashboard"
    className="mb-5 inline-flex items-center text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
  >
    ← Back to Dashboard
  </Link>
        <h2 className="text-3xl font-bold text-slate-900">
          Manage Products
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Add, edit and manage your spare parts catalogue.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-2xl bg-white p-6 shadow-sm sm:p-8"
        >
          <h3 className="text-xl font-semibold text-slate-900">
            {editingId ? "Edit Product" : "Add a New Product"}
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Product Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Brake Pads"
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
                placeholder="e.g. Brakes"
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
                placeholder="e.g. Bosch"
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
                placeholder="Enter part number"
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
                placeholder="Enter price"
                className={inputClass}
                required
                min="0.01"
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
                placeholder="https://example.com/image.jpg"
                className={inputClass}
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
              placeholder="Enter product details..."
              rows={4}
              className={inputClass}
            />
          </div>

          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              name="isReturnable"
              checked={form.isReturnable}
              onChange={handleChange}
              className="h-4 w-4 accent-orange-600"
            />
            This product is returnable
          </label>

          {message && (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              {message}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-orange-600 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
            >
              {loading
                ? "Saving..."
                : editingId
                  ? "Save"
                  : "Add Product"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="mt-12">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-900">
              Product Catalogue
            </h3>

            <span className="text-sm text-slate-500">
              {products.length} products
            </span>
          </div>

          {fetching ? (
            <p className="text-slate-600">Loading products...</p>
          ) : products.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center text-slate-500">
              No products found.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-200 text-slate-700">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Brand</th>
                    <th className="p-4">Part Number</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Returnable</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-t border-slate-200"
                    >
                      <td className="p-4 font-medium text-slate-900">
                        {product.name}
                      </td>
                      <td className="p-4">{product.category}</td>
                      <td className="p-4">{product.brand || "—"}</td>
                      <td className="p-4">{product.partNumber || "—"}</td>
                      <td className="p-4 font-semibold">
                        ₹{Number(product.price).toFixed(2)}
                      </td>
                      <td className="p-4">
                        {product.isReturnable ? "Yes" : "No"}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => handleEdit(product)}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeactivate(product)}
                            className="font-semibold text-red-600 hover:text-red-800"
                          >
                            Deactivate
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
