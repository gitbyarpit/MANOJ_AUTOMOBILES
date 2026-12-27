
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

export async function GET() {
  try {
    const products = await db.orm.public.Product.limit(5).all();

    return NextResponse.json({
      success: true,
      message: "Database connected successfully",
      productCount: products.length,
      products,
    });
  } catch (error) {
    console.error("Database test failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 500 }
    );
  }
}
