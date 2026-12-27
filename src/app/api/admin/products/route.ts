import { BigNumber } from "@prisma/orm-postgres/runtime";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required"),
  category: z.string().trim().min(2).default("General"),
  brand: z.string().trim().optional(),
  partNumber: z.string().trim().optional(),
  description: z.string().trim().optional(),
  price: z.coerce.number().positive("Price must be greater than zero"),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
  isReturnable: z.boolean().default(true),
});

async function checkAdmin() {
  const session = await getSession();

  if (!session) {
    return {
      authorized: false,
      status: 401,
      message: "Authentication required.",
    };
  }

  if (session.role !== "ADMIN") {
    return {
      authorized: false,
      status: 403,
      message: "Admin access required.",
    };
  }

  return { authorized: true };
}

// GET: Fetch all active products
export async function GET() {
  try {
    const auth = await checkAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const products = await db.orm.public.Product
      .where({ isActive: true })
      .all();

    return NextResponse.json({
      success: true,
      products: products.map((product) => ({
        ...product,
        price: product.price.toString(),
      })),
    });
  } catch (error) {
    console.error("Fetch products error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch products." },
      { status: 500 }
    );
  }
}

// POST: Create a new product
export async function POST(request: Request) {
  try {
    const auth = await checkAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const body = await request.json();
    const result = productSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product details.",
          errors: result.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = result.data;

    const product = await db.orm.public.Product.create({
      name: data.name,
      category: data.category,
      brand: data.brand || null,
      partNumber: data.partNumber || null,
      description: data.description || null,
      price: new BigNumber(data.price.toString()),
      imageUrl: data.imageUrl || null,
      isReturnable: data.isReturnable,
      isActive: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully.",
        product: {
          ...product,
          price: product.price.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create product error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to add product." },
      { status: 500 }
    );
  }
}