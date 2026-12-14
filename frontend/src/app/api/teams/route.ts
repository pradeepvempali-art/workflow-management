
import { NextRequest, NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_URL || "http://localhost:4000";

// GET - Fetch all teams
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const response = await fetch(`${backendUrl}/api/teams`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Fetch teams error:", error);

    return NextResponse.json(
      { message: "Unable to load teams." },
      { status: 500 }
    );
  }
}

// POST - Create a new team
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await fetch(`${backendUrl}/api/teams`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Create team error:", error);

    return NextResponse.json(
      { message: "Unable to create team." },
      { status: 500 }
    );
  }
}
