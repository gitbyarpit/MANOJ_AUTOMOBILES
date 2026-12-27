
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const decisionSchema = z.object({
  decision: z.enum(["ACCEPTED", "REJECTED"]),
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
    const validation = decisionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: "Choose Accept or Reject." },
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

    if (order.status !== "BILL_SENT") {
      return NextResponse.json(
        {
          success: false,
          message: "This order does not have a bill awaiting your decision.",
        },
        { status: 400 }
      );
    }

    const updatedOrder = await db.orm.public.Order
      .where({
        id: orderId,
        mechanicId: session.userId,
        status: "BILL_SENT",
      })
      .updateFirst({
        status: validation.data.decision,
      });

    if (!updatedOrder) {
      return NextResponse.json(
        {
          success: false,
          message: "The bill status has changed. Refresh your orders.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        validation.data.decision === "ACCEPTED"
          ? "Final bill accepted."
          : "Final bill rejected.",
      status: validation.data.decision,
    });
  } catch (error) {
    console.error("Bill decision error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to submit your decision." },
      { status: 500 }
    );
  }
}
