import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { db } from "@/prisma/db";

const loginSchema = z.object({
  phone: z.string().trim().regex(/^[6-9]\d{9}$/),
  password: z.string().min(8),
});

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or invalid.");
  }

  return new TextEncoder().encode(secret);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid mobile number and password.",
        },
        { status: 400 }
      );
    }

    const { phone, password } = result.data;

    const users = await db.orm.public.User.where({ phone }).all();

    const account = users[0];

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid mobile number or password.",
        },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(
      password,
      account.passwordHash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid mobile number or password.",
        },
        { status: 401 }
      );
    }

    const token = await new SignJWT({
      userId: account.id,
      role: account.role,
      phone: account.phone,
      name: account.name,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .sign(getSecretKey());

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: account.id,
        name: account.name,
        phone: account.phone,
        role: account.role,
      },
    });

    const requestUrl = new URL(request.url);
    const isHttps = requestUrl.protocol === "https:";

    response.cookies.set("session", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Login failed. Please try again.",
      },
      { status: 500 }
    );
  }
}