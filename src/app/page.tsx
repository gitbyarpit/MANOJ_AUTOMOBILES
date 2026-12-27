import Link from "next/link";
import { getSession } from "@/lib/auth";
import LogoutButton from "../components/LogoutButton";
import MechanicNavActions from "./components/MechanicNavActions";
import HomeProductSearch from "./components/HomeProductSearch";

const categories = [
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

export default async function Home() {
  const session = await getSession();

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 px-6 py-5 text-white md:px-10">
        <Link href="/" className="text-2xl font-bold">
          MANOJ <span className="text-orange-500">AUTOMOBILES</span>
        </Link>

        <div className="flex items-center gap-6">
          {session?.role === "MECHANIC" ? (
            <MechanicNavActions cartKey={`manoj-cart-${session.userId}`} />
          ) : session?.role === "ADMIN" ? (
            <>
              <Link href="/" className="hover:text-orange-400">
                Home
              </Link>

              <Link
                href="/admin/dashboard"
                className="hover:text-orange-400"
              >
                Admin Dashboard
              </Link>

              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/" className="hover:text-orange-400">
                Home
              </Link>

              <Link href="/login" className="hover:text-orange-400">
                Login
              </Link>

              <Link
                href="/register"
                className="rounded-lg bg-orange-500 px-5 py-2 font-semibold hover:bg-orange-600"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-slate-900 px-5 py-24 text-center text-white md:px-10">
        <p className="mb-4 font-semibold uppercase tracking-widest text-orange-400">
          Your Trusted Automotive Partner
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
          Every Spare Part You Need,
          <br />
          <span className="text-orange-500">In One Place.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-lg text-slate-300">
          Order quality four-wheeler spare parts directly
          from Manoj Automobiles.
        </p>

        {session?.role === "MECHANIC" ? (
          <HomeProductSearch />
        ) : (
          <div className="mt-10">
            <Link
              href="/login"
              className="inline-block rounded-lg bg-orange-500 px-8 py-3 font-semibold text-white hover:bg-orange-600"
            >
              Login to Browse Products
            </Link>
          </div>
        )}
      </section>

      {/* Categories */}
      <section id="categories" className="px-5 py-16 md:px-10">
        <h2 className="text-center text-3xl font-bold text-slate-900">
          Browse Categories
        </h2>

        <p className="mt-3 text-center text-slate-500">
          Find the spare parts you need.
        </p>

        <div className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-6 md:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category}
              href={
                session?.role === "MECHANIC"
                  ? `/mechanic/products?category=${encodeURIComponent(category)}`
                  : "/login"
              }
              className="rounded-xl border border-slate-200 bg-white p-8 text-center font-semibold text-slate-800 shadow-sm transition hover:-translate-y-1 hover:border-orange-400 hover:shadow-lg"
            >
              {category}
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white px-5 py-16 md:px-10">
        <h2 className="text-center text-3xl font-bold text-slate-900">
          How It Works
        </h2>

        <div className="mx-auto mt-12 grid max-w-5xl gap-10 text-center md:grid-cols-3">
          <div>
            <h3 className="text-xl font-bold">01. Select Products</h3>
            <p className="mt-3 text-slate-500">
              Browse our catalogue and select the parts you need.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-bold">02. Confirm Your Order</h3>
            <p className="mt-3 text-slate-500">
              We verify availability and send you the final bill.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-bold">03. Complete Payment</h3>
            <p className="mt-3 text-slate-500">
              Approve your bill and pay through UPI.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 px-10 py-8 text-center text-slate-400">
        <p className="font-semibold text-white">MANOJ AUTOMOBILES</p>

        <p className="mt-2 text-sm">
          Your Trusted Automotive Spare Parts Partner.
        </p>

        <p className="mt-4 text-xs">
          © 2026 Manoj Automobiles. All rights reserved.
        </p>
      </footer>
    </main>
  );
}