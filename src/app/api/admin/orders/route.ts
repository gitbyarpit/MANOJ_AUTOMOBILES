import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

export async function GET() {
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

    const orders = await db.orm.public.Order.where({}).all();

    const result = [];

    for (const order of orders) {
      const mechanics = await db.orm.public.User
        .where({ id: order.mechanicId })
        .all();

      const items = await db.orm.public.OrderItem
        .where({ orderId: order.id })
        .all();

      const mechanic = mechanics[0];

      result.push({
        id: order.id,
        status: order.status,
        provisionalTotal: order.provisionalTotal.toString(),
        finalTotal: order.finalTotal?.toString() ?? null,
        billSentAt: order.billSentAt,
        paymentReference: order.paymentReference,
        paidAt: order.paidAt,
        createdAt: order.createdAt,

        deliveryName: order.deliveryName,
        deliveryPhone: order.deliveryPhone,
        deliveryAddress: order.deliveryAddress,
        deliveryCharge: order.deliveryCharge.toString(),

        mechanic: mechanic
          ? {
              id: mechanic.id,
              name: mechanic.name,
              phone: mechanic.phone,
              address: mechanic.address,
            }
          : null,

        items: items.map((item) => ({
          id: item.id,
          productName: item.productName,
          brand: item.brand,
          partNumber: item.partNumber,
          unitPrice: item.unitPrice.toString(),
          quantity: item.quantity,
          subtotal: item.subtotal.toString(),
          finalQuantity: item.finalQuantity,
          finalUnitPrice: item.finalUnitPrice?.toString() ?? null,
          finalSubtotal: item.finalSubtotal?.toString() ?? null,
        })),
      });
    }

    result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      success: true,
      orders: result,
    });
  } catch (error) {
    console.error("Admin orders error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch orders.",
      },
      { status: 500 }
    );
  }
}