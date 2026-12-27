"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const DELIVERY_CHARGE = 200;

type Product = {
  id: number;
  name: string;
  category: string;
  brand: string | null;
  partNumber: string | null;
  price: string;
  isReturnable: boolean;
};

export default function MechanicCartPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartKey, setCartKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [confirmedTotal, setConfirmedTotal] = useState("");

  useEffect(() => {
    async function loadCart() {
      try {
        const response = await fetch("/api/mechanic/products");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load cart.");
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
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCart();
  }, []);

  useEffect(() => {
    if (cartKey) {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    }
  }, [cart, cartKey]);

  const cartProducts = useMemo(() => {
    return products
      .filter((product) => (cart[product.id] || 0) > 0)
      .map((product) => ({
        ...product,
        quantity: cart[product.id],
      }));
  }, [products, cart]);

  const totalItems = cartProducts.reduce(
    (total, product) => total + product.quantity,
    0
  );

  const totalAmount = cartProducts.reduce(
    (total, product) =>
      total + Number(product.price) * product.quantity,
    0
  );

  const provisionalTotal = totalAmount + DELIVERY_CHARGE;

  function updateQuantity(productId: number, quantity: number) {
    setCart((previous) => {
      const updated = { ...previous };

      if (quantity <= 0) {
        delete updated[productId];
      } else {
        updated[productId] = quantity;
      }

      return updated;
    });
  }

  function clearCart() {
    setCart({});
  }

  async function placeOrder() {
    if (submitting || cartProducts.length === 0) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/mechanic/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cartProducts.map((product) => ({
            productId: product.id,
            quantity: product.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to place your order.");
      }

      setOrderId(data.orderId);
      setConfirmedTotal(data.provisionalTotal);
      setSuccess(data.message || "Your order request has been submitted.");

      setCart({});

      if (cartKey) {
        localStorage.removeItem(cartKey);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/mechanic/products"
          className="text-base font-semibold text-orange-600 hover:underline"
        >
          ← Back
        </Link>

        <h1 className="mt-6 text-3xl font-extrabold text-slate-950 sm:text-4xl">
          Your Cart
        </h1>

        <p className="mt-2 text-base leading-relaxed text-slate-600">
          Review your selected spare parts before placing an order request.
        </p>

        {success && (
          <div className="mt-8 rounded-xl border border-green-200 bg-green-50 p-6">
            <h2 className="text-xl font-bold text-green-800">
              Order submitted successfully
            </h2>

            <p className="mt-2 text-green-700">{success}</p>

            <div className="mt-4 space-y-1 text-sm text-green-800">
              <p>
                <strong>Order ID:</strong> #{orderId}
              </p>

              <p>
                <strong>Provisional Total:</strong> ₹
                {Number(confirmedTotal).toLocaleString("en-IN")}
              </p>

              <p>
                <strong>Status:</strong> Pending shop review
              </p>
            </div>

            <p className="mt-4 text-sm text-green-700">
              The shop will check availability and send you the final bill.
              Do not make payment until you receive and accept that bill.
            </p>

            <Link
              href="/mechanic/dashboard"
              className="mt-5 inline-block rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
            >
              Back to Dashboard
            </Link>
          </div>
        )}

        {loading ? (
          <p className="py-12 text-center text-slate-700">
            Loading cart...
          </p>
        ) : error ? (
          <p className="mt-8 rounded-xl bg-red-50 p-5 font-medium text-red-700">
            {error}
          </p>
        ) : success ? null : cartProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
            <h2 className="text-xl font-bold text-slate-900">
              Your cart is empty
            </h2>

            <p className="mt-2 text-slate-600">
              Browse the catalogue and add spare parts to your cart.
            </p>

            <Link
              href="/mechanic/products"
              className="mt-6 inline-block rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">

            <div className="space-y-4 lg:col-span-2">

              {cartProducts.map((product) => (
                <div
                  key={product.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-5 sm:flex-row">

                    <div className="min-w-0">
                      <h2 className="text-xl font-bold text-slate-950">
                        {product.name}
                      </h2>

                      <p className="mt-2 text-base text-slate-600">
                        {product.brand || "Brand not specified"}
                      </p>

                      {product.partNumber && (
                        <p className="mt-1 text-base text-slate-600">
                          Part No: {product.partNumber}
                        </p>
                      )}

                      <p className="mt-3 text-base font-medium text-slate-800">
                        Rate: ₹
                        {Number(product.price).toLocaleString("en-IN")}
                      </p>

                      <p className="mt-1 text-sm font-medium text-slate-600">
                        {product.isReturnable
                          ? "Returnable"
                          : "Non-returnable"}
                      </p>
                    </div>

                   <div className="flex flex-wrap items-center gap-3">
  <button
    type="button"
    aria-label={`Decrease quantity of ${product.name}`}
    onClick={() =>
      updateQuantity(product.id, product.quantity - 1)
    }
    disabled={submitting}
    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-400 bg-white text-lg font-bold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
  >
    −
  </button>

  <span className="min-w-8 text-center text-lg font-bold tabular-nums text-slate-950">
    {product.quantity}
  </span>

  <button
    type="button"
    aria-label={`Increase quantity of ${product.name}`}
    onClick={() =>
      updateQuantity(product.id, product.quantity + 1)
    }
    disabled={submitting}
    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-400 bg-white text-lg font-bold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
  >
    +
  </button>

  <button
    type="button"
    onClick={() => updateQuantity(product.id, 0)}
    disabled={submitting}
    className="ml-1 text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
  >
    Remove
  </button>
</div>
                  </div>

                  <div className="mt-5 border-t border-slate-200 pt-4 text-right text-lg font-bold text-slate-950">
                    Subtotal: ₹
                    {(
                      Number(product.price) * product.quantity
                    ).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={clearCart}
                disabled={submitting}
                className="rounded-lg py-2 text-base font-semibold text-red-600 hover:underline disabled:opacity-50"
              >
                Clear Entire Cart
              </button>

            </div>

            {/* Order summary */}
            <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

              <h2 className="text-xl font-bold text-slate-950">
                Order Summary
              </h2>

              <div className="mt-5 flex justify-between text-base text-slate-700">
                <span>Total Items</span>
                <span className="font-bold tabular-nums text-slate-950">
                  {totalItems}
                </span>
              </div>

              <div className="mt-4 flex justify-between text-base text-slate-700">
                <span>Products Subtotal</span>
                <span className="font-semibold tabular-nums text-slate-950">
                  ₹{totalAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-3 flex justify-between text-base text-slate-700">
                <span>Delivery Charge</span>
                <span className="font-semibold tabular-nums text-slate-950">
                  ₹{DELIVERY_CHARGE.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="my-5 border-t border-slate-200" />

              <div className="flex justify-between gap-3 text-lg font-extrabold text-slate-950">
                <span>Provisional Total</span>
                <span className="tabular-nums">
                  ₹{provisionalTotal.toLocaleString("en-IN")}
                </span>
              </div>

              <button
                type="button"
                onClick={placeOrder}
                disabled={submitting || cartProducts.length === 0}
                className="mt-6 w-full rounded-lg bg-orange-500 px-4 py-4 text-base font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                {submitting ? "Submitting Order..." : "Place Order"}
              </button>

            </aside>
          </div>
        )}
      </div>
    </main>
  );
}