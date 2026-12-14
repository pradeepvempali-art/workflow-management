
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    return {
      error: NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      ),
    };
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
    return {
      error: NextResponse.json(
        { message: "Authentication failed" },
        { status: profileResponse.status }
      ),
    };
  }

  const profile = await profileResponse.json();
//   const userId = profile.id ?? profile.user?.id;
const userId = profile.userId ?? profile.id ?? profile.user?.id;

  if (!userId) {
    return {
      error: NextResponse.json(
        { message: "User ID not found" },
        { status: 401 }
      ),
    };
  }

  return { accessToken, userId, backendUrl };
}

async function forwardResponse(response: Response) {
  const text = await response.text();

  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  return NextResponse.json(data, {
    status: response.status,
  });
}

// GET /api/notifications
export async function GET() {
  try {
    const auth = await getAuthenticatedUser();

    if ("error" in auth) return auth.error;

    const response = await fetch(
      `${auth.backendUrl}/api/notifications/user/${auth.userId}`,
      {
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
        },
        cache: "no-store",
      }
    );

    return forwardResponse(response);
  } catch (error) {
    console.error("Get notifications error:", error);

    return NextResponse.json(
      { message: "Unable to fetch notifications" },
      { status: 500 }
    );
  }
}

// PATCH /api/notifications?action=read&id=...
// PATCH /api/notifications?action=read-all
export async function PATCH(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();

    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");
    const id = searchParams.get("id");

    let backendPath: string;

    if (action === "read" && id) {
      backendPath = `/api/notifications/${encodeURIComponent(id)}/read`;
    } else if (action === "read-all") {
      backendPath = `/api/notifications/user/${auth.userId}/read-all`;
    } else {
      return NextResponse.json(
        { message: "Invalid notification action" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${auth.backendUrl}${backendPath}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
        },
        cache: "no-store",
      }
    );

    return forwardResponse(response);
  } catch (error) {
    console.error("Update notification error:", error);

    return NextResponse.json(
      { message: "Unable to update notification" },
      { status: 500 }
    );
  }
}

// DELETE /api/notifications?id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();

    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { message: "Notification ID is required" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${auth.backendUrl}/api/notifications/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
        },
        cache: "no-store",
      }
    );

    return forwardResponse(response);
  } catch (error) {
    console.error("Delete notification error:", error);

    return NextResponse.json(
      { message: "Unable to delete notification" },
      { status: 500 }
    );
  }
}
