"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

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

function ProductsContent() {
  const searchParams = useSearchParams();
  const categoryFromUrl = searchParams.get("category") || "All";

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(categoryFromUrl);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartReady, setCartReady] = useState(false);
  const [cartKey, setCartKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSelectedCategory(categoryFromUrl);
  }, [categoryFromUrl]);

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch("/api/mechanic/products");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load products.");
        }

        setProducts(data.products);

        const key = `manoj-cart-${data.mechanicId}`;
        setCartKey(key);

        const savedCart = localStorage.getItem(key);

        if (savedCart) {
          try {
            const parsedCart = JSON.parse(savedCart);

            if (
              parsedCart &&
              typeof parsedCart === "object" &&
              !Array.isArray(parsedCart)
            ) {
              setCart(parsedCart);
            }
          } catch {
            localStorage.removeItem(key);
          }
        }

        setCartReady(true);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  useEffect(() => {
    if (cartReady && cartKey) {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    }
  }, [cart, cartKey, cartReady]);

  const categories = [
    "All",
    "Engine Parts",
    "Clutch & Transmission",
    "Brake System",
    "Suspension & Steering",
    "Electrical & Electronics",
    "Filters",
    "Cooling System",
    "Fuel System",
    "Body Parts",
    "Lights & Lighting",
    "AC & Heating",
    "Exhaust System",
    "Wheels & Tyres",
    "Batteries",
    "Interior Parts",
    "Exterior Accessories",
    "Lubricants & Oils",
    "Belts & Hoses",
    "Sensors",
    "General Accessories",
  ];

  const filteredProducts = products.filter((product) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(searchText) ||
      (product.brand || "").toLowerCase().includes(searchText) ||
      (product.partNumber || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      product.category.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  function addToCart(productId: number) {
    setCart((previous) => ({
      ...previous,
      [productId]: (previous[productId] || 0) + 1,
    }));

    setMessage("Product added to cart.");
    setTimeout(() => setMessage(""), 2000);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl">

        {/* Header and Cart */}
        <div className="mb-6 flex items-start justify-between gap-3 sm:mb-8">

          <div className="min-w-0">
            <Link
              href="/"
              className="text-sm font-medium text-orange-600 hover:underline"
            >
              ← Back to Home
            </Link>

            <h1 className="mt-3 text-2xl font-bold leading-tight text-slate-900 sm:mt-4 sm:text-3xl">
              {selectedCategory === "All"
                ? "Spare Parts Catalogue"
                : `${selectedCategory} Parts`}
            </h1>

            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Browse and search spare parts from Manoj Automobiles.
            </p>
          </div>

          <Link
            href="/mechanic/cart"
            className="shrink-0 whitespace-nowrap rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 sm:px-5 sm:text-base"
          >
            Cart ({cartCount})
          </Link>
        </div>

        {/* Success Message */}
        {message && (
          <p className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {/* Search and Category Filter */}
        <div className="mb-7 flex w-full items-center gap-2 sm:gap-3">

          <input
            type="text"
            placeholder="Search products, brand or part number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 sm:px-4 sm:text-base"
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-[105px] shrink-0 rounded-xl border border-slate-300 bg-white px-2 py-3 text-sm font-medium text-slate-800 outline-none focus:border-orange-500 sm:w-[180px] sm:px-4 sm:text-base"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

        </div>

        {/* Product Loading and Results */}
        {loading ? (
          <p className="py-12 text-center text-slate-600">
            Loading products...
          </p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-5 text-center text-red-700">
            {error}
          </p>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center sm:p-12">
            <h2 className="text-xl font-semibold text-slate-800">
              No products found
            </h2>

            <p className="mt-2 text-slate-500">
              Try a different search or category.
            </p>

            {selectedCategory !== "All" && (
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  window.history.replaceState(
                    null,
                    "",
                    "/mechanic/products"
                  );
                }}
                className="mt-4 font-semibold text-orange-600 hover:underline"
              >
                View All Products
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-48 w-full object-contain bg-white sm:h-52"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-slate-100 text-slate-400">
                    No product image
                  </div>
                )}

                <div className="p-5">

                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                      {product.category}
                    </span>

                    <span
                      className={`text-xs font-medium ${
                        product.isReturnable
                          ? "text-green-700"
                          : "text-red-600"
                      }`}
                    >
                      {product.isReturnable
                        ? "Returnable"
                        : "Non-returnable"}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {product.name}
                  </h2>

                  {product.brand && (
                    <p className="mt-1 text-sm text-slate-600">
                      Brand: {product.brand}
                    </p>
                  )}

                  {product.partNumber && (
                    <p className="mt-1 text-sm text-slate-600">
                      Part No: {product.partNumber}
                    </p>
                  )}

                  {product.description && (
                    <p className="mt-3 text-sm text-slate-500">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-5 border-t border-slate-100 pt-4">

                    <p className="text-2xl font-bold text-slate-900">
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Availability will be confirmed by the shop.
                    </p>

                    <button
                      onClick={() => addToCart(product.id)}
                      className="mt-4 w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white transition hover:bg-orange-600"
                    >
                      Add to Cart
                      {cart[product.id]
                        ? ` (${cart[product.id]} added)`
                        : ""}
                    </button>

                  </div>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>
    </main>
  );
}

export default function MechanicProductsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-6">
          Loading catalogue...
        </main>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}