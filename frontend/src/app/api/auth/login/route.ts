
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const response = await fetch(`${backendUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: body.email,
        password: body.password,
      }),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || "Invalid email or password" },
        { status: response.status },
      );
    }

    const result = NextResponse.json({
      message: "Login successful",
      user: data.user,
    });

    result.cookies.set("accessToken", data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return result;
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the server" },
      { status: 500 },
    );
  }
}
