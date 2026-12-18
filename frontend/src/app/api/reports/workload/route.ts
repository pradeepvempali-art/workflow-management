import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

// GET /api/reports/workload?teamId=...
export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  const teamId = request.nextUrl.searchParams.get("teamId");
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";

  try {
    const response = await fetch(`${BACKEND_URL}/api/reports/workload${query}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Workload error:", error);
    return NextResponse.json({ message: "Unable to load workload" }, { status: 500 });
  }
}
