import Link from "next/link";
import { requireMechanic } from "@/lib/require-auth";

export default async function MechanicDashboard() {
  const session = await requireMechanic();

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="flex items-center justify-between bg-slate-950 px-8 py-5 text-white">
        <h1 className="text-xl font-bold">
          MANOJ <span className="text-orange-500">AUTOMOBILES</span>
        </h1>
      </nav>

      {/* Dashboard Content */}
      <section className="mx-auto max-w-6xl px-6 py-10">
        {/* Back to Home */}
        <Link
          href="/"
          className="mb-8 inline-block text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
        >
          ← Back to Home
        </Link>

        {/* Heading */}
        <h2 className="text-3xl font-bold text-slate-900">
          My Dashboard
        </h2>

        <p className="mt-2 text-slate-500">
          Welcome back. Manage your spare-parts orders here.
        </p>

        {/* Dashboard Cards */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Link
            href="/mechanic/products"
            className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:border-orange-400 hover:shadow-md"
          >
            <h3 className="text-xl font-bold text-slate-900">
              Browse Products
            </h3>

            <p className="mt-3 text-sm text-slate-500">
              Explore our spare-parts catalogue.
            </p>
          </Link>

          <Link
            href="/mechanic/orders"
            className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:border-orange-400 hover:shadow-md"
          >
            <h3 className="text-xl font-bold text-slate-900">
              My Orders
            </h3>

            <p className="mt-3 text-sm text-slate-500">
              View your order requests and bills.
            </p>
          </Link>
        </div>
      </section>
    </main>
  );
}