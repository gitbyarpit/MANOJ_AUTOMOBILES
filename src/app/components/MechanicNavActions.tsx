"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LogoutButton from "../../components/LogoutButton";

export default function MechanicNavActions({
  cartKey,
}: {
  cartKey: string;
}) {
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    function updateCartCount() {
      try {
        const savedCart = localStorage.getItem(cartKey);
        const cart = savedCart ? JSON.parse(savedCart) : {};

        const count = Object.values(cart).reduce(
          (total: number, quantity) =>
            total + (typeof quantity === "number" ? quantity : 0),
          0
        );

        setCartCount(count);
      } catch {
        setCartCount(0);
      }
    }

    updateCartCount();

    window.addEventListener("manoj-cart-updated", updateCartCount);

    return () => {
      window.removeEventListener("manoj-cart-updated", updateCartCount);
    };
  }, [cartKey]);

  return (
    <>
      <Link href="/" className="hover:text-orange-400">
        Home
      </Link>
      <Link href="/mechanic/products" className="hover:text-orange-400">
  Catalogue
</Link>
      <Link href="/mechanic/orders" className="hover:text-orange-400">
        My Orders
      </Link>

      <Link
        href="/mechanic/cart"
        aria-label={`Shopping cart with ${cartCount} items`}
        className="relative flex items-center hover:text-orange-400"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="25"
          height="25"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>

        <span className="absolute -right-3 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-xs font-bold text-white">
          {cartCount}
        </span>
      </Link>

      <LogoutButton />
    </>
  );
}