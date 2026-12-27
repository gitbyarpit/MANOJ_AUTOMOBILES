
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: Request,
  context: RouteContext
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Please log in." },
        { status: 401 }
      );
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID." },
        { status: 400 }
      );
    }

    const orders = await db.orm.public.Order
      .where({ id: orderId })
      .all();

    const order = orders[0];

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    if (order.status !== "ACCEPTED") {
      return NextResponse.json(
        {
          success: false,
          message: "Only accepted orders can be marked as paid.",
        },
        { status: 400 }
      );
    }

    if (
      !order.paymentReference ||
      order.paymentReference.trim().length < 6
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "No valid payment reference has been submitted.",
        },
        { status: 400 }
      );
    }

    // Update only if the order is still ACCEPTED.
    const updatedOrder = await db.orm.public.Order
      .where({
        id: orderId,
        status: "ACCEPTED",
      })
      .updateFirst({
        status: "PAID",
        paidAt: new Date(),
      });

    if (!updatedOrder) {
      return NextResponse.json(
        {
          success: false,
          message: "Order status changed. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Payment verified. Order #${orderId} is now marked as PAID.`,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify payment.",
      },
      { status: 500 }
    );
  }
}
