
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("accessToken")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const profileResponse = await fetch(
      `${backendUrl}/api/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    if (!profileResponse.ok) {
      return NextResponse.json(
        { message: "Authentication failed" },
        { status: profileResponse.status }
      );
    }

    const profileData = await profileResponse.json();
    const userId = profileData.id ?? profileData.user?.id;

    if (!userId) {
      return NextResponse.json(
        { message: "User ID not found" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${backendUrl}/api/notifications/user/${userId}/unread-count`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || "Failed to fetch notifications" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Unread notification API error:", error);

    return NextResponse.json(
      { message: "Unable to fetch unread notifications" },
      { status: 500 }
    );
  }
}
