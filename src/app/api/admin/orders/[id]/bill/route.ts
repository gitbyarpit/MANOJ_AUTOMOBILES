import { BigNumber } from "@prisma/orm-postgres/runtime";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const billSchema = z.object({
  items: z
    .array(
      z.object({
        orderItemId: z.number().int().positive(),
        finalQuantity: z.number().int().min(0),
        finalUnitPrice: z.number().nonnegative(),
      })
    )
    .min(1, "Bill must contain at least one item."),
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

    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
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
    const validation = billSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.error.issues[0]?.message ?? "Invalid bill.",
        },
        { status: 400 }
      );
    }

    const orderResults = await db.orm.public.Order
      .where({ id: orderId })
      .all();

    const order = orderResults[0];

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    if (
      order.status !== "PENDING" &&
      order.status !== "REVIEWING" &&
      order.status !== "REJECTED"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This order cannot be billed in its current status.",
        },
        { status: 400 }
      );
    }

    const existingItems = await db.orm.public.OrderItem
      .where({ orderId })
      .all();

    const submittedItems = validation.data.items;
    const submittedIds = new Set(
      submittedItems.map((item) => item.orderItemId)
    );

    if (submittedIds.size !== submittedItems.length) {
      return NextResponse.json(
        { success: false, message: "Duplicate order items are not allowed." },
        { status: 400 }
      );
    }

    if (
      existingItems.length !== submittedItems.length ||
      existingItems.some((item) => !submittedIds.has(item.id))
    ) {
      return NextResponse.json(
        { success: false, message: "Bill items do not match this order." },
        { status: 400 }
      );
    }

    let productTotalPaise = 0;

    const finalItems = submittedItems.map((submitted) => {
      const original = existingItems.find(
        (item) => item.id === submitted.orderItemId
      );

      if (!original || submitted.finalQuantity > original.quantity) {
        throw new Error(
          "Final quantity cannot exceed the ordered quantity."
        );
      }

      if (
        !Number.isFinite(submitted.finalUnitPrice) ||
        submitted.finalUnitPrice > Number.MAX_SAFE_INTEGER / 100
      ) {
        throw new Error("Invalid or excessively large price.");
      }

      const pricePaise = Math.round(submitted.finalUnitPrice * 100);
      const subtotalPaise = pricePaise * submitted.finalQuantity;

      if (
        !Number.isSafeInteger(pricePaise) ||
        !Number.isSafeInteger(subtotalPaise)
      ) {
        throw new Error("Invalid or excessively large price.");
      }

      productTotalPaise += subtotalPaise;

      return {
        id: original.id,
        finalQuantity: submitted.finalQuantity,
        finalUnitPrice: new BigNumber(
          (pricePaise / 100).toFixed(2)
        ),
        finalSubtotal: new BigNumber(
          (subtotalPaise / 100).toFixed(2)
        ),
      };
    });

    const deliveryChargePaise = Math.round(
      Number(order.deliveryCharge.toString()) * 100
    );

    if (
      !Number.isSafeInteger(productTotalPaise) ||
      !Number.isSafeInteger(deliveryChargePaise) ||
      deliveryChargePaise < 0
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid bill total." },
        { status: 400 }
      );
    }

    const totalPaise = productTotalPaise + deliveryChargePaise;

    if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Final bill total must be greater than zero.",
        },
        { status: 400 }
      );
    }

    const finalTotal = new BigNumber(
      (totalPaise / 100).toFixed(2)
    );

    await db.transaction(async (tx) => {
      for (const item of finalItems) {
        await tx.orm.public.OrderItem
          .where({ id: item.id })
          .updateFirst({
            finalQuantity: item.finalQuantity,
            finalUnitPrice: item.finalUnitPrice,
            finalSubtotal: item.finalSubtotal,
          });
      }

      await tx.orm.public.Order
        .where({ id: orderId })
        .updateFirst({
          finalTotal,
          billSentAt: new Date(),
          status: "BILL_SENT",
        });
    });

    return NextResponse.json({
      success: true,
      message: "Final bill sent successfully.",
      orderId,
      productTotal: (productTotalPaise / 100).toFixed(2),
      deliveryCharge: order.deliveryCharge.toString(),
      finalTotal: finalTotal.toString(),
    });
  } catch (error) {
    console.error("Send final bill error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to send final bill.",
      },
      { status: 500 }
    );
  }
}