import { BigNumber } from "@prisma/orm-postgres/runtime";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const productSchema = z.object({
  name: z.string().trim().min(2),
  category: z.string().trim().min(2),
  brand: z.string().trim().optional(),
  partNumber: z.string().trim().optional(),
  description: z.string().trim().optional(),
  price: z.coerce.number().positive(),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
  isReturnable: z.boolean(),
});

async function checkAdmin() {
  const session = await getSession();

  if (!session) {
    return { authorized: false, status: 401, message: "Authentication required." };
  }

  if (session.role !== "ADMIN") {
    return { authorized: false, status: 403, message: "Admin access required." };
  }

  return { authorized: true };
}

// PUT: Update a product
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id } = await params;
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const result = productSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: "Invalid product details." },
        { status: 400 }
      );
    }

    const data = result.data;

    const product = await db.orm.public.Product
      .where({ id: productId })
      .updateFirst({
        name: data.name,
        category: data.category,
        brand: data.brand || null,
        partNumber: data.partNumber || null,
        description: data.description || null,
        price: new BigNumber(data.price.toString()),
        imageUrl: data.imageUrl || null,
        isReturnable: data.isReturnable,
      });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully.",
      product: {
        ...product,
        price: product.price.toString(),
      },
    });
  } catch (error) {
    console.error("Update product error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update product." },
      { status: 500 }
    );
  }
}

// DELETE: Deactivate a product instead of permanently deleting it
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id } = await params;
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const product = await db.orm.public.Product
      .where({ id: productId })
      .updateFirst({ isActive: false });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product deactivated successfully.",
    });
  } catch (error) {
    console.error("Deactivate product error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to deactivate product." },
      { status: 500 }
    );
  }
}
