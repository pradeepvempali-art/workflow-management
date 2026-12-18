import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

// GET /api/reports?range=7|30|90
export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  const range = request.nextUrl.searchParams.get("range") ?? "30";

  try {
    const response = await fetch(
      `${BACKEND_URL}/api/reports?range=${encodeURIComponent(range)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Reports error:", error);
    return NextResponse.json({ message: "Unable to load reports" }, { status: 500 });
  }
}
