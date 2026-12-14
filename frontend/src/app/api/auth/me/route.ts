
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("accessToken")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const response = await fetch(`${backendUrl}/api/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || "Failed to fetch profile" },
        { status: response.status }
      );
    }

    return NextResponse.json({ user: data });
  } catch (error) {
    console.error("Profile API error:", error);

    return NextResponse.json(
      { message: "Unable to fetch user profile" },
      { status: 500 }
    );
  }
}
