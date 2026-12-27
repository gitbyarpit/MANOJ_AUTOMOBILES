
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const paymentSchema = z.object({
  paymentReference: z
    .string()
    .trim()
    .min(6, "Enter a valid UPI transaction reference.")
    .max(100, "Transaction reference is too long."),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Please log in." },
        { status: 401 }
      );
    }

    if (session.role !== "MECHANIC") {
      return NextResponse.json(
        { success: false, message: "Mechanic access required." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = paymentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            validation.error.issues[0]?.message ??
            "Invalid payment reference.",
        },
        { status: 400 }
      );
    }

    const orders = await db.orm.public.Order
      .where({ id: orderId })
      .all();

    const order = orders[0];

    if (!order || order.mechanicId !== session.userId) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    if (order.status !== "ACCEPTED") {
      return NextResponse.json(
        {
          success: false,
          message: "Payment can only be submitted for an accepted bill.",
        },
        { status: 400 }
      );
    }

    if (!order.finalTotal || Number(order.finalTotal.toString()) <= 0) {
      return NextResponse.json(
        { success: false, message: "This order has no valid final bill." },
        { status: 400 }
      );
    }

    if (order.paymentReference) {
      return NextResponse.json(
        {
          success: false,
          message: "A payment reference has already been submitted.",
        },
        { status: 409 }
      );
    }

    const updatedOrder = await db.orm.public.Order
      .where({
        id: orderId,
        mechanicId: session.userId,
        status: "ACCEPTED",
        paymentReference: null,
      })
      .updateFirst({
        paymentReference: validation.data.paymentReference,
      });

    if (!updatedOrder) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment submission could not be saved. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment reference submitted. The shop will verify your payment.",
    });
  } catch (error) {
    console.error("Payment submission error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to submit payment reference." },
      { status: 500 }
    );
  }
}
