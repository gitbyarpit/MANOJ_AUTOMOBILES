"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type OrderItem = {
  id: number;
  productName: string;
  brand: string | null;
  partNumber: string | null;
  unitPrice: string;
  quantity: number;
  subtotal: string;
  finalQuantity: number | null;
  finalUnitPrice: string | null;
  finalSubtotal: string | null;
};

type Order = {
  id: number;
  status: string;
  provisionalTotal: string;
  finalTotal: string | null;
  billSentAt: string | null;
  createdAt: string;
  paymentReference?: string | null;
  paidAt?: string | null;
  deliveryName: string | null;
  deliveryPhone: string | null;
  deliveryAddress: string | null;
  deliveryCharge: string;
  items: OrderItem[];
};

export default function MechanicOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [shopUpiId, setShopUpiId] = useState("");
  const [shopUpiName, setShopUpiName] = useState("Manoj Automobiles");
  const [paymentReferences, setPaymentReferences] = useState<
    Record<number, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  async function fetchOrders() {
    try {
      setLoading(true);

      const response = await fetch("/api/mechanic/orders");
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to load orders.");
        return;
      }

      setOrders(data.orders || []);
      setShopUpiId(data.shopUpiId || "");
      setShopUpiName(data.shopUpiName || "Manoj Automobiles");
      setMessage("");
    } catch {
      setMessage("Something went wrong while loading orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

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

  function statusLabel(status: string) {
    return status.replaceAll("_", " ");
  }

  function statusStyle(status: string) {
    switch (status) {
      case "PAID":
        return "bg-green-50 text-green-700 border-green-200";
      case "BILL_SENT":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "ACCEPTED":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "REJECTED":
      case "CANCELLED":
        return "bg-red-50 text-red-700 border-red-200";
      case "REVIEWING":
        return "bg-purple-50 text-purple-700 border-purple-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  }

  function getUpiPaymentLink(order: Order) {
    if (!shopUpiId || !order.finalTotal) return "";

    const params = new URLSearchParams({
      pa: shopUpiId,
      pn: shopUpiName,
      am: Number(order.finalTotal).toFixed(2),
      cu: "INR",
      tn: `Manoj Automobiles Order ${order.id}`,
    });

    return `upi://pay?${params.toString()}`;
  }

  async function submitDecision(
    orderId: number,
    decision: "ACCEPTED" | "REJECTED"
  ) {
    const action = decision === "ACCEPTED" ? "accept" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this bill?`)) {
      return;
    }

    try {
      setProcessingId(orderId);
      setMessage("");

      const response = await fetch(
        `/api/mechanic/orders/${orderId}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to submit your decision.");
        return;
      }

      setMessage(data.message);
      await fetchOrders();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  async function submitPaymentReference(orderId: number) {
    const reference = paymentReferences[orderId]?.trim();

    if (!reference || reference.length < 6) {
      setMessage("Enter a valid UPI transaction reference.");
      return;
    }

    if (
      !window.confirm(
        "Have you completed the UPI payment? Submit this transaction reference for verification?"
      )
    ) {
      return;
    }

    try {
      setProcessingId(orderId);
      setMessage("");

      const response = await fetch(
        `/api/mechanic/orders/${orderId}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentReference: reference }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to submit payment reference.");
        return;
      }

      setMessage(data.message);
      setPaymentReferences((previous) => ({
        ...previous,
        [orderId]: "",
      }));

      await fetchOrders();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-5xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Orders
            </h1>
            <p className="mt-1.5 text-base text-slate-600">
              Track your orders, review bills and manage payments.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Home
          </Link>
        </div>

        {/* Message */}
        {message && (
          <div className="mb-5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-base text-slate-700">
            {message}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-base text-slate-600">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-semibold text-slate-800">
              No orders yet
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Your submitted orders will appear here.
            </p>
            <Link
              href="/mechanic/products"
              className="mt-5 inline-block rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const hasFinalBill = order.finalTotal !== null;

              const productsSubtotal = hasFinalBill
                ? Number(order.finalTotal) - Number(order.deliveryCharge)
                : Number(order.provisionalTotal) -
                  Number(order.deliveryCharge);

              return (
                <section
                  key={order.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Order Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Order #{order.id}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        Placed At: {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1.5 text-sm font-bold ${statusStyle(
                        order.status
                      )}`}
                    >
                      {statusLabel(order.status)}
                    </span>
                  </div>

                  <div className="space-y-5 p-5">

                    {/* Delivery Details */}
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <h3 className="mb-3 text-base font-semibold text-slate-800">
                        Delivery Details
                      </h3>

                      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-700">
                        <p>
                          <span className="font-semibold text-slate-800">
                            Name:
                          </span>{" "}
                          {order.deliveryName || "Not available"}
                        </p>

                        <p>
                          <span className="font-semibold text-slate-800">
                            Phone:
                          </span>{" "}
                          {order.deliveryPhone || "Not available"}
                        </p>
                      </div>

                      <p className="mt-2 text-sm text-slate-700">
                        <span className="font-semibold text-slate-800">
                          Address:
                        </span>{" "}
                        {order.deliveryAddress || "Not provided"}
                      </p>
                    </div>

                    {/* Order Items */}
                    <div>
                      <h3 className="mb-3 text-base font-semibold text-slate-800">
                        List Items
                      </h3>

                      <div className="divide-y divide-slate-100">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-semibold text-slate-800">
                                {item.productName}
                              </p>

                              <p className="mt-1 text-sm text-slate-600">
                                {item.brand || "No brand"}
                                {item.partNumber
                                  ? ` • ${item.partNumber}`
                                  : ""}
                              </p>

                              <p className="mt-2 text-sm text-slate-700">
                                Quantity:{" "}
                                {item.finalQuantity ?? item.quantity} × ₹
                                {formatPrice(
                                  item.finalUnitPrice ?? item.unitPrice
                                )}
                              </p>
                            </div>

                            <p className="whitespace-nowrap text-base font-semibold text-orange-600">
                              ₹
                              {formatPrice(
                                item.finalSubtotal ?? item.subtotal
                              )}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bill Summary */}
                    <div className="rounded-lg border border-slate-200 p-4">
                      <h3 className="text-base font-semibold text-slate-800">
                        Bill Summary
                      </h3>

                      <div className="mt-3 space-y-2.5 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-600">
                            Products Subtotal
                          </span>
                          <span className="font-medium text-slate-800">
                            ₹{formatPrice(productsSubtotal)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-slate-600">
                            Delivery Charge
                          </span>
                          <span className="font-medium text-slate-800">
                            ₹{formatPrice(order.deliveryCharge)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4 border-t border-slate-200 pt-3">
                          <span className="text-base font-semibold text-slate-800">
                            {hasFinalBill ? "Total" : "Provisional Total"}
                          </span>
                          <span className="text-xl font-bold text-orange-600">
                            ₹
                            {formatPrice(
                              hasFinalBill
                                ? order.finalTotal!
                                : order.provisionalTotal
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Accept or Reject Bill */}
                    {order.status === "BILL_SENT" && (
                      <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
                        <p className="text-base font-semibold text-orange-900">
                          Your final bill is ready.
                        </p>
                        <p className="mt-1 text-sm text-orange-900">
                          Review the quantities and prices before making your
                          decision.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            onClick={() =>
                              submitDecision(order.id, "ACCEPTED")
                            }
                            disabled={processingId !== null}
                            className="rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                          >
                            {processingId === order.id
                              ? "Processing..."
                              : "Accept Bill"}
                          </button>

                          <button
                            onClick={() =>
                              submitDecision(order.id, "REJECTED")
                            }
                            disabled={processingId !== null}
                            className="rounded-lg border border-red-300 bg-white px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            Reject Bill
                          </button>
                        </div>
                      </div>
                    )}

                    {/* UPI Payment */}
                    {order.status === "ACCEPTED" && (
                      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                        <h3 className="text-base font-bold text-blue-900">
                          Complete your UPI payment
                        </h3>

                        <p className="mt-2 text-base text-blue-900">
                          Pay ₹{formatPrice(order.finalTotal || "0")} and submit your UPI transaction reference for verification.
                        </p>

                        {shopUpiId ? (
                          <>
                            {/* Pay Now Button */}
                            <a
                              href={getUpiPaymentLink(order)}
                              className="mt-4 flex w-full items-center justify-center rounded-lg bg-green-600 px-5 py-3 text-base font-bold text-white transition hover:bg-green-700"
                            >
                              Pay ₹
                              {formatPrice(order.finalTotal || "0")}
                            </a>
                            {/* UPI ID */}
                            
                          </>
                        ) : (
                          <p className="mt-3 text-sm text-red-700">
                            Shop UPI details are not configured. Contact the
                            shop.
                          </p>
                        )}
                        <input
  type="text"
  value={paymentReferences[order.id] || ""}
  onChange={(event) =>
    setPaymentReferences((previous) => ({
      ...previous,
      [order.id]: event.target.value,
    }))
  }
  placeholder="Enter reference ID for verification"
  autoComplete="off"
  className="mt-3 w-full rounded-lg border border-slate-400 bg-white px-4 py-4 text-base font-semibold text-slate-900 placeholder:text-slate-500 placeholder:font-medium outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
/>

                        <button
                          type="button"
                          onClick={() => submitPaymentReference(order.id)}
                          disabled={processingId !== null || !shopUpiId}
                          className="mt-3 rounded-lg bg-blue-700 px-5 py-3 text-base font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
                        >
                          {processingId === order.id
                            ? "Submitting..."
                            : "Submit Payment Reference"}
                        </button>

                        <p className="mt-3 text-sm text-blue-900">
                          Wait while we confirm your payment.
                        </p>
                      </div>
                    )}

                    {/* Payment Awaiting Verification */}
                    {order.paymentReference && order.status !== "PAID" && (
                      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                        Payment reference submitted:{" "}
                        <strong>{order.paymentReference}</strong>
                        <p className="mt-1">
                          Awaiting verification by Manoj Automobiles.
                        </p>
                      </div>
                    )}

                    {/* Rejected Bill */}
                    {order.status === "REJECTED" && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        You rejected this bill. The shop can prepare a revised
                        bill.
                      </div>
                    )}

                    {/* Paid */}
                    {order.status === "PAID" && (
                      <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                        <p className="font-medium">
                          Your payment has been verified.
                          <br />
                          You will receive your order within 1 hour.
                        </p>

                        {order.paidAt && (
                          <p className="mt-1">
                            Paid At: {formatDate(order.paidAt)}
                          </p>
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