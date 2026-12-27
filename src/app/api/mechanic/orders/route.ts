import { BigNumber } from "@prisma/orm-postgres/runtime";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const DELIVERY_CHARGE_PAISE = 20000;

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().positive().max(10000),
      })
    )
    .min(1, "Your cart is empty."),
});

function toPaise(price: string): number {
  const [whole, fraction = ""] = price.split(".");
  return (
    Number(whole) * 100 +
    Number((fraction + "00").slice(0, 2))
  );
}

export async function POST(request: Request) {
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

    // Fetch registered delivery details from the database.
    const users = await db.orm.public.User
      .where({ id: session.userId })
      .all();

    const mechanic = users[0];

    if (!mechanic) {
      return NextResponse.json(
        { success: false, message: "Mechanic account not found." },
        { status: 404 }
      );
    }

    if (!mechanic.address?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Your delivery address is missing. Please update your registered address before placing an order.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = orderSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            validation.error.issues[0]?.message ?? "Invalid order.",
        },
        { status: 400 }
      );
    }

    // Combine duplicate product IDs.
    const quantities = new Map<number, number>();

    for (const item of validation.data.items) {
      const newQuantity =
        (quantities.get(item.productId) ?? 0) + item.quantity;

      if (newQuantity > 10000) {
        return NextResponse.json(
          {
            success: false,
            message: "Maximum quantity per product is 10,000.",
          },
          { status: 400 }
        );
      }

      quantities.set(item.productId, newQuantity);
    }

    const orderItems: Array<{
      productId: number;
      productName: string;
      brand: string | null;
      partNumber: string | null;
      unitPrice: BigNumber;
      quantity: number;
      subtotal: BigNumber;
    }> = [];

    let productTotalPaise = 0;

    // Fetch current product details and calculate prices.
    for (const [productId, quantity] of quantities) {
      const products = await db.orm.public.Product
        .where({ id: productId })
        .all();

      const product = products[0];

      if (!product || !product.isActive) {
        return NextResponse.json(
          {
            success: false,
            message: `Product ${productId} is unavailable.`,
          },
          { status: 400 }
        );
      }

      const unitPrice = product.price.toString();
      const unitPricePaise = toPaise(unitPrice);
      const subtotalPaise = unitPricePaise * quantity;

      productTotalPaise += subtotalPaise;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        partNumber: product.partNumber,
        unitPrice: new BigNumber(unitPrice),
        quantity,
        subtotal: new BigNumber(
          (subtotalPaise / 100).toFixed(2)
        ),
      });
    }

    // Add the flat delivery charge once per order.
    const totalPaise = productTotalPaise + DELIVERY_CHARGE_PAISE;

    if (!Number.isSafeInteger(totalPaise)) {
      return NextResponse.json(
        {
          success: false,
          message: "Order total is too large.",
        },
        { status: 400 }
      );
    }

    const deliveryCharge = new BigNumber("200");

    const provisionalTotal = new BigNumber(
      (totalPaise / 100).toFixed(2)
    );

    // Create the order and its items atomically.
    const order = await db.transaction(async (tx) => {
      const createdOrder = await tx.orm.public.Order.create({
        mechanicId: session.userId,
        status: "PENDING",
        provisionalTotal,
        deliveryName: mechanic.name,
        deliveryPhone: mechanic.phone,
        deliveryAddress: mechanic.address,
        deliveryCharge,
      });

      for (const item of orderItems) {
        await tx.orm.public.OrderItem.create({
          orderId: createdOrder.id,
          productId: item.productId,
          productName: item.productName,
          brand: item.brand,
          partNumber: item.partNumber,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          subtotal: item.subtotal,
        });
      }

      return createdOrder;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Order placed successfully.",
        orderId: order.id,
        productTotal: (productTotalPaise / 100).toFixed(2),
        deliveryCharge: "200.00",
        provisionalTotal: provisionalTotal.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Place order error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to place your order.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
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

    const orders = await db.orm.public.Order
      .where({ mechanicId: session.userId })
      .all();

    const result = [];

    for (const order of orders) {
      const items = await db.orm.public.OrderItem
        .where({ orderId: order.id })
        .all();

      result.push({
        id: order.id,
        status: order.status,
        provisionalTotal: order.provisionalTotal.toString(),
        finalTotal: order.finalTotal?.toString() ?? null,
        deliveryName: order.deliveryName,
        deliveryPhone: order.deliveryPhone,
        deliveryAddress: order.deliveryAddress,
        deliveryCharge: order.deliveryCharge.toString(),
        billSentAt: order.billSentAt,
        paymentReference: order.paymentReference,
        paidAt: order.paidAt,
        createdAt: order.createdAt,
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
      shopUpiId: process.env.SHOP_UPI_ID || "",
      shopUpiName: process.env.SHOP_UPI_NAME || "Manoj Automobiles",
      orders: result,
    });
  } catch (error) {
    console.error("Mechanic orders error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch your orders.",
      },
      { status: 500 }
    );
  }
}