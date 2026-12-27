import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    // Allow both ADMIN and MECHANIC to browse products
    if (!["ADMIN", "MECHANIC"].includes(session.role)) {
      return NextResponse.json(
        { success: false, message: "Access denied." },
        { status: 403 }
      );
    }

    const products = await db.orm.public.Product
      .where({ isActive: true })
      .all();

    const formattedProducts = products.map((product) => ({
      ...product,
      price: product.price.toString(),
    }));

    return NextResponse.json({
      success: true,
      mechanicId: session.userId,
      products: formattedProducts,
    });
  } catch (error) {
    console.error("Products API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch products." },
      { status: 500 }
    );
  }
}
