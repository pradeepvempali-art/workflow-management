
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const { projectId } = await params;

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const response = await fetch(
      `${backendUrl}/api/activity-logs/project/${projectId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Activity Logs API error:", error);

    return NextResponse.json(
      { message: "Unable to load activity logs." },
      { status: 500 }
    );
  }
}
