"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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

export default function HomeProductSearch() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartKey, setCartKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProducts() {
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
            setCart(JSON.parse(savedCart));
          } catch {
            localStorage.removeItem(key);
          }
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    if (!searchText) return [];

    return products.filter((product) => {
      return (
        product.name.toLowerCase().includes(searchText) ||
        (product.brand || "").toLowerCase().includes(searchText) ||
        (product.partNumber || "").toLowerCase().includes(searchText)
      );
    });
  }, [products, search]);

  function addToCart(productId: number) {
    const updatedCart = {
      ...cart,
      [productId]: (cart[productId] || 0) + 1,
    };

    setCart(updatedCart);

    if (cartKey) {
      localStorage.setItem(cartKey, JSON.stringify(updatedCart));
    }

    window.dispatchEvent(new Event("manoj-cart-updated"));

    setMessage("Product added to cart.");

    setTimeout(() => {
      setMessage("");
    }, 2000);
  }

  return (
    <div className="mx-auto mt-10 max-w-2xl">
      <div className="flex overflow-hidden rounded-xl bg-white p-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name, brand or part number..."
          className="min-w-0 flex-1 px-4 text-black outline-none"
        />

        <button
          type="button"
          className="rounded-lg bg-slate-500 px-4 py-2 font-semibold text-white hover:bg-orange-600"
        >
          🔍︎
        </button>
      </div>

      {message && (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {loading && (
        <p className="mt-4 text-sm text-slate-300">
          Loading products...
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {search.trim() && !loading && !error && (
        <div className="mt-5 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-white p-3 text-left shadow-xl">
          {filteredProducts.length === 0 ? (
            <p className="p-4 text-center text-slate-500">
              No matching products found.
            </p>
          ) : (
            filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {product.brand || product.category}
                  </p>

                  {product.partNumber && (
                    <p className="text-xs text-slate-400">
                      Part No: {product.partNumber}
                    </p>
                  )}

                  <p className="mt-2 font-bold text-slate-900">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(product.id)}
                  className="shrink-0 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  Add to Cart
                </button>
              </div>
            ))
          )}

         
        </div>
      )}
    </div>
  );
}