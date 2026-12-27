import Link from "next/link";
import { requireAdmin } from "@/lib/require-auth";
import { db } from "@/prisma/db";
import LogoutButton from "@/components/LogoutButton";

function formatPrice(value: unknown) {
  return Number(value ?? 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value: Date) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "PENDING":
      return "bg-yellow-100 text-yellow-800";
    case "REVIEWING":
      return "bg-blue-100 text-blue-800";
    case "BILL_SENT":
      return "bg-purple-100 text-purple-800";
    case "ACCEPTED":
      return "bg-indigo-100 text-indigo-800";
    case "PAID":
      return "bg-green-100 text-green-800";
    case "REJECTED":
    case "CANCELLED":
      return "bg-red-100 text-red-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default async function AdminDashboardPage() {
  await requireAdmin();

  const [orders, products] = await Promise.all([
    db.orm.public.Order.where({}).all(),
    db.orm.public.Product.where({}).all(),
  ]);

  const ordersWithMechanics = await Promise.all(
    orders.map(async (order) => {
      const mechanics = await db.orm.public.User.where({
        id: order.mechanicId,
      }).all();

      return {
        ...order,
        mechanic: mechanics[0] ?? null,
      };
    })
  );

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  ).length;

  const reviewingOrders = orders.filter(
    (order) => order.status === "REVIEWING"
  ).length;

  const billsAwaitingDecision = orders.filter(
    (order) => order.status === "BILL_SENT"
  ).length;

  const acceptedOrders = orders.filter(
    (order) => order.status === "ACCEPTED"
  ).length;

  const paidOrders = orders.filter(
    (order) => order.status === "PAID"
  );

  const rejectedOrders = orders.filter(
    (order) => order.status === "REJECTED"
  ).length;

  const cancelledOrders = orders.filter(
    (order) => order.status === "CANCELLED"
  ).length;

  const totalRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.finalTotal ?? 0),
    0
  );

  const activeProducts = products.filter(
    (product) => product.isActive
  ).length;

  const recentOrders = [...ordersWithMechanics]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const stats = [
    {
      label: "Total Orders",
      value: totalOrders,
      description: "All orders received",
      color: "text-slate-900",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      description: "Need your attention",
      color: "text-yellow-600",
    },
    {
      label: "Under Review",
      value: reviewingOrders,
      description: "Currently being reviewed",
      color: "text-blue-600",
    },
    {
      label: "Bills Awaiting Approval",
      value: billsAwaitingDecision,
      description: "Waiting for mechanic",
      color: "text-purple-600",
    },
    {
      label: "Accepted Orders",
      value: acceptedOrders,
      description: "Awaiting payment",
      color: "text-indigo-600",
    },
    {
      label: "Paid Orders",
      value: paidOrders.length,
      description: "Payment verified",
      color: "text-green-600",
    },
    {
      label: "Rejected / Cancelled",
      value: rejectedOrders + cancelledOrders,
      description: `${rejectedOrders} rejected, ${cancelledOrders} cancelled`,
      color: "text-red-600",
    },
    {
      label: "Active Products",
      value: activeProducts,
      description: "Available in catalogue",
      color: "text-orange-600",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Admin Dashboard
            </h1>

            <p className="mt-2 text-slate-500">
              Manage your inventory, oversee orders, track sales, and monitor payments.
            </p>
          </div>

          <LogoutButton />
        </header>

        <section className="mt-8 rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
          <p className="text-sm font-medium text-slate-300">
            Verified Revenue
          </p>

          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
            {formatPrice(totalRevenue)}
          </h2>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">
            Quick Actions
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/admin/products"
              className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-orange-300 hover:shadow-md"
            >
              <h3 className="text-lg font-bold text-orange-600">
                Add Products →
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Add or remove spare parts, update prices and manage your catalogue.
              </p>
            </Link>

            <Link
              href="/admin/catalogue"
              className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-orange-300 hover:shadow-md"
            >
              <h3 className="text-lg font-bold text-orange-600">
                Edit Catalogue →
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                View active products as cards with images, brands and prices.
              </p>

            </Link>

            <Link
              href="/admin/orders"
              className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-orange-300 hover:shadow-md"
            >
              <h3 className="text-lg font-bold text-orange-600">
                Manage Orders →
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Review orders, prepare final bills and verify payments.
              </p>
            </Link>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Order statuses and catalogue statistics.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>

                <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
                  {stat.value}
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  {stat.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Recent Orders
            </h2>

            <Link
              href="/admin/orders"
              className="text-sm font-semibold text-orange-600 hover:underline"
            >
              View All Orders →
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {recentOrders.length === 0 ? (
              <p className="p-8 text-center text-slate-500">
                No orders yet.
              </p>
            ) : (
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Order ID</th>
                    <th className="px-5 py-4 font-semibold">Name</th>
                    <th className="px-5 py-4 font-semibold">Contact</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        #{order.id}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        {order.mechanic?.name ?? "Unknown"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {order.mechanic?.phone ?? "—"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        {formatPrice(
                          order.finalTotal ?? order.provisionalTotal
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                            order.status
                          )}`}
                        >
                          {order.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          href="/admin/orders"
                          className="font-semibold text-orange-600 hover:underline"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-sm text-slate-400">
          Manoj Automobiles Admin Panel
        </footer>
      </div>
    </main>
  );
}