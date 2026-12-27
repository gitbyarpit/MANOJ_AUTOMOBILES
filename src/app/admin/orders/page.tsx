"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type OrderItem = {
  id: number;
  productName: string;
  brand: string | null;
  partNumber: string | null;
  unitPrice: string;
  quantity: number;
  subtotal: string;
};

type Order = {
  id: number;
  status: string;
  provisionalTotal: string;
  finalTotal: string | null;
  paymentReference: string | null;
  paidAt: string | null;
  billSentAt: string | null;
  createdAt: string;
  deliveryName: string | null;
  deliveryPhone: string | null;
  deliveryAddress: string | null;
  deliveryCharge: string;
  mechanic: {
    id: number;
    name: string;
    phone: string;
    address: string | null;
  } | null;
  items: OrderItem[];
};

type BillItemDraft = {
  quantity: string;
  unitPrice: string;
};

const statusFilters = [
  { label: "All Orders", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Under Review", value: "REVIEWING" },
  { label: "Bill Sent", value: "BILL_SENT" },
  { label: "Accepted", value: "ACCEPTED" },
  { label: "Paid", value: "PAID" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [billDrafts, setBillDrafts] = useState<
    Record<number, Record<number, BillItemDraft>>
  >({});
  const [sendingOrderId, setSendingOrderId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  async function fetchOrders() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/orders");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    if (selectedStatus === "ALL") return orders;

    return orders.filter((order) => order.status === selectedStatus);
  }, [orders, selectedStatus]);

  function getStatusCount(status: string) {
    if (status === "ALL") return orders.length;

    return orders.filter((order) => order.status === status).length;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function formatPrice(price: string | number) {
    return Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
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

  function initializeBill(order: Order) {
    setBillDrafts((previous) => {
      if (previous[order.id]) return previous;

      const items: Record<number, BillItemDraft> = {};

      for (const item of order.items) {
        items[item.id] = {
          quantity: String(item.quantity),
          unitPrice: item.unitPrice,
        };
      }

      return {
        ...previous,
        [order.id]: items,
      };
    });
  }

  function updateBillItem(
    orderId: number,
    itemId: number,
    field: keyof BillItemDraft,
    value: string
  ) {
    setBillDrafts((previous) => ({
      ...previous,
      [orderId]: {
        ...previous[orderId],
        [itemId]: {
          ...previous[orderId]?.[itemId],
          [field]: value,
        },
      },
    }));
  }

  function getFinalTotal(order: Order) {
    const drafts = billDrafts[order.id];

    if (!drafts) return 0;

    const productTotalPaise = order.items.reduce((total, item) => {
      const draft = drafts[item.id];

      const quantity = Number(draft?.quantity ?? item.quantity);
      const price = Number(draft?.unitPrice ?? item.unitPrice);

      if (
        !Number.isInteger(quantity) ||
        quantity < 0 ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        return total;
      }

      const pricePaise = Math.round(price * 100);

      return total + pricePaise * quantity;
    }, 0);

    const deliveryChargePaise = Math.round(
      Number(order.deliveryCharge) * 100
    );

    return productTotalPaise + deliveryChargePaise;
  }

  async function sendFinalBill(order: Order) {
    const drafts = billDrafts[order.id];

    if (!drafts) {
      setError("Please initialize the bill first.");
      return;
    }

    const items = order.items.map((item) => {
      const draft = drafts[item.id];

      return {
        orderItemId: item.id,
        finalQuantity: Number(draft?.quantity),
        finalUnitPrice: Number(draft?.unitPrice),
      };
    });

    for (const item of items) {
      const originalItem = order.items.find(
        (original) => original.id === item.orderItemId
      );

      if (
        !Number.isInteger(item.finalQuantity) ||
        item.finalQuantity < 0 ||
        item.finalQuantity > (originalItem?.quantity ?? 0) ||
        !Number.isFinite(item.finalUnitPrice) ||
        item.finalUnitPrice < 0
      ) {
        setError("Check all quantities and prices before sending the bill.");
        return;
      }
    }

    const totalPaise = items.reduce(
      (total, item) =>
        total + Math.round(item.finalUnitPrice * 100) * item.finalQuantity,
      0
    );

    if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
      setError("The final bill total must be greater than zero.");
      return;
    }

    const deliveryChargePaise = Math.round(
      Number(order.deliveryCharge) * 100
    );

    const confirmed = window.confirm(
      `Send final bill of ₹${formatPrice(
        (totalPaise + deliveryChargePaise) / 100
      )} (including ₹${formatPrice(
        order.deliveryCharge
      )} delivery charge) for Order #${order.id}?`
    );

    if (!confirmed) return;

    try {
      setSendingOrderId(order.id);
      setError("");
      setMessage("");

      const response = await fetch(`/api/admin/orders/${order.id}/bill`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ items }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send final bill.");
      }

      setMessage(`Final bill sent successfully for Order #${order.id}.`);
      await fetchOrders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSendingOrderId(null);
    }
  }

  async function verifyPayment(order: Order) {
    if (!order.paymentReference) {
      setError("No payment reference has been submitted.");
      return;
    }

    const confirmed = window.confirm(
      `Have you verified transaction ${order.paymentReference} and confirmed receipt of ₹${formatPrice(order.finalTotal || "0")}?`
    );

    if (!confirmed) return;

    try {
      setSendingOrderId(order.id);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/admin/orders/${order.id}/payment/verify`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to verify payment.");
      }

      setMessage(`Payment verified for Order #${order.id}.`);
      await fetchOrders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSendingOrderId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/dashboard"
          className="text-sm font-medium text-orange-600 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Orders
            </h1>
            <p className="mt-2 text-slate-500">
              Review orders and prepare final bills.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total Orders</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {orders.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Pending Orders</p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {getStatusCount("PENDING")}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Paid Orders</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {getStatusCount("PAID")}
            </p>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-slate-900">
            Filter Orders
          </h2>

          <div className="flex flex-wrap gap-2">
            {statusFilters.map((filter) => {
              const isSelected = selectedStatus === filter.value;
              const count = getStatusCount(filter.value);

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setSelectedStatus(filter.value)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    isSelected
                      ? "border-orange-600 bg-orange-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-600"
                  }`}
                >
                  {filter.label}
                  <span className="ml-2 opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-5 text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-8 rounded-xl bg-green-50 p-5 text-green-700">
            {message}
          </div>
        )}

        {loading ? (
          <p className="py-16 text-center text-slate-500">
            Loading orders...
          </p>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <h2 className="text-xl font-bold text-slate-800">
              No orders yet
            </h2>
            <p className="mt-2 text-slate-500">
              Orders submitted by mechanics will appear here.
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <h2 className="text-xl font-bold text-slate-800">
              No {selectedStatus.replaceAll("_", " ").toLowerCase()} orders
            </h2>
            <p className="mt-2 text-slate-500">
              There are currently no orders with this status.
            </p>
            <button
              type="button"
              onClick={() => setSelectedStatus("ALL")}
              className="mt-4 font-semibold text-orange-600 hover:underline"
            >
              Show all orders
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {filteredOrders.map((order) => {
              const canPrepareBill =
                order.status === "PENDING" ||
                order.status === "REVIEWING" ||
                order.status === "REJECTED";

              const drafts = billDrafts[order.id];

              return (
                <section
                  key={order.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Order #{order.id}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${statusStyle(
                        order.status
                      )}`}
                    >
                      {order.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="grid gap-6 p-5 md:grid-cols-3">
                    <div>
                      <h3 className="font-bold text-slate-800">
                        Mechanic Details
                      </h3>

                      {order.mechanic ? (
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                          <p>
                            <strong>Name:</strong> {order.mechanic.name}
                          </p>
                          <p>
                            <strong>Phone:</strong> {order.mechanic.phone}
                          </p>
                          <p>
                            <strong>Address:</strong>{" "}
                            {order.mechanic.address || "Not provided"}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-red-600">
                          Mechanic details unavailable.
                        </p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-800">
                        Delivery Details
                      </h3>

                      <div className="mt-3 space-y-2 text-sm text-slate-600">
                        <p>
                          <strong>Name:</strong>{" "}
                          {order.deliveryName || order.mechanic?.name || "Not available"}
                        </p>
                        <p>
                          <strong>Phone:</strong>{" "}
                          {order.deliveryPhone || order.mechanic?.phone || "Not available"}
                        </p>
                        <p>
                          <strong>Address:</strong>{" "}
                          {order.deliveryAddress || order.mechanic?.address || "Not provided"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-800">
                        Order Summary
                      </h3>

                      <p className="mt-3 text-sm text-slate-600">
                        Products: {order.items.length}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Total Units:{" "}
                        {order.items.reduce(
                          (total, item) => total + item.quantity,
                          0
                        )}
                      </p>

                      <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
                        <div className="flex justify-between">
                          <span>Products Total</span>
                          <span>
                            ₹{formatPrice(
                              Number(order.provisionalTotal) -
                                Number(order.deliveryCharge)
                            )}
                          </span>
                        </div>

                        <div className="flex justify-between">
                          <span>Delivery Charge</span>
                          <span>₹{formatPrice(order.deliveryCharge)}</span>
                        </div>

                        <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                          <span>Provisional Total</span>
                          <span>₹{formatPrice(order.provisionalTotal)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 p-5">
                    <h3 className="font-bold text-slate-800">
                      {canPrepareBill
                        ? "Review and Prepare Final Bill"
                        : "Ordered Products"}
                    </h3>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="pb-3 pr-4">Product</th>
                            <th className="pb-3 pr-4">Part Number</th>
                            <th className="pb-3 pr-4">Original Price</th>
                            <th className="pb-3 pr-4">Ordered Qty</th>
                            {canPrepareBill && (
                              <>
                                <th className="pb-3 pr-4">Final Qty</th>
                                <th className="pb-3 pr-4">Final Unit Price</th>
                              </>
                            )}
                            <th className="pb-3 text-right">Subtotal</th>
                          </tr>
                        </thead>

                        <tbody>
                          {order.items.map((item) => {
                            const draft = drafts?.[item.id];

                            const finalQuantity = Number(
                              draft?.quantity ?? item.quantity
                            );
                            const finalPrice = Number(
                              draft?.unitPrice ?? item.unitPrice
                            );

                            const validDraft =
                              Number.isInteger(finalQuantity) &&
                              finalQuantity >= 0 &&
                              finalQuantity <= item.quantity &&
                              Number.isFinite(finalPrice) &&
                              finalPrice >= 0;

                            const finalSubtotal = validDraft
                              ? Math.round(finalPrice * 100) * finalQuantity
                              : 0;

                            return (
                              <tr
                                key={item.id}
                                className="border-b border-slate-100 last:border-0"
                              >
                                <td className="py-4 pr-4">
                                  <p className="font-semibold text-slate-800">
                                    {item.productName}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {item.brand || "Brand not specified"}
                                  </p>
                                </td>

                                <td className="py-4 pr-4 text-slate-600">
                                  {item.partNumber || "—"}
                                </td>

                                <td className="py-4 pr-4 text-slate-600">
                                  ₹{formatPrice(item.unitPrice)}
                                </td>

                                <td className="py-4 pr-4 text-slate-600">
                                  {item.quantity}
                                </td>

                                {canPrepareBill && (
                                  <>
                                    <td className="py-4 pr-4">
                                      <input
                                        type="number"
                                        min="0"
                                        max={item.quantity}
                                        step="1"
                                        value={draft?.quantity ?? item.quantity}
                                        onFocus={() => initializeBill(order)}
                                        onChange={(event) => {
                                          initializeBill(order);
                                          updateBillItem(
                                            order.id,
                                            item.id,
                                            "quantity",
                                            event.target.value
                                          );
                                        }}
                                        className="w-24 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-orange-500"
                                      />
                                    </td>

                                    <td className="py-4 pr-4">
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={
                                          draft?.unitPrice ?? item.unitPrice
                                        }
                                        onFocus={() => initializeBill(order)}
                                        onChange={(event) => {
                                          initializeBill(order);
                                          updateBillItem(
                                            order.id,
                                            item.id,
                                            "unitPrice",
                                            event.target.value
                                          );
                                        }}
                                        className="w-32 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-orange-500"
                                      />
                                    </td>
                                  </>
                                )}

                                <td className="py-4 text-right font-semibold text-slate-900">
                                  ₹
                                  {formatPrice(
                                    canPrepareBill
                                      ? finalSubtotal / 100
                                      : item.subtotal
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {(order.status === "ACCEPTED" ||
                      order.status === "PAID") && (
                      <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <h3 className="font-bold text-blue-900">
                          Payment Information
                        </h3>

                        <p className="mt-3 text-sm text-blue-800">
                          Final bill amount: ₹
                          {formatPrice(order.finalTotal || "0")}
                        </p>

                        {order.paymentReference ? (
                          <p className="mt-2 break-all text-sm text-blue-800">
                            UPI Transaction Reference:{" "}
                            <strong>{order.paymentReference}</strong>
                          </p>
                        ) : (
                          <p className="mt-2 text-sm text-blue-800">
                            Mechanic has not submitted a payment reference yet.
                          </p>
                        )}

                        {order.status === "ACCEPTED" &&
                          order.paymentReference && (
                            <div className="mt-4">
                              

                              <button
                                type="button"
                                onClick={() => verifyPayment(order)}
                                disabled={sendingOrderId === order.id}
                                className="rounded-lg bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                              >
                                {sendingOrderId === order.id
                                  ? "Verifying..."
                                  : "Verify Payment"}
                              </button>
                            </div>
                          )}

                        {order.status === "PAID" && (
                          <p className="mt-3 font-semibold text-green-700">
                            Payment verified.
                            {order.paidAt && (
                              <span className="block text-sm font-normal">
                                Verified on: {formatDate(order.paidAt)}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    )}

                    {canPrepareBill && (
                      <div className="mt-6 rounded-xl bg-slate-50 p-5">
                        {!drafts ? (
                          <button
                            type="button"
                            onClick={() => initializeBill(order)}
                            className="rounded-lg border border-orange-500 px-5 py-3 font-semibold text-orange-600 hover:bg-orange-50"
                          >
                            Prepare Final Bill
                          </button>
                        ) : (
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm text-slate-500">
                                Final Bill Breakdown
                              </p>

                              <div className="mt-2 space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span>Products Total</span>
                                  <span>
                                    ₹{formatPrice(
                                      (getFinalTotal(order) -
                                        Math.round(Number(order.deliveryCharge) * 100)) /
                                        100
                                    )}
                                  </span>
                                </div>

                                <div className="flex justify-between">
                                  <span>Delivery Charge</span>
                                  <span>₹{formatPrice(order.deliveryCharge)}</span>
                                </div>

                                <div className="flex justify-between border-t border-slate-200 pt-2 text-xl font-bold text-slate-900">
                                  <span>Final Total</span>
                                  <span>₹{formatPrice(getFinalTotal(order) / 100)}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => sendFinalBill(order)}
                              disabled={sendingOrderId === order.id}
                              className="rounded-lg bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                            >
                              {sendingOrderId === order.id
                                ? "Sending Bill..."
                                : "Send Final Bill"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}