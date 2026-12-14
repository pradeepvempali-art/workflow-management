
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function forwardUserRequest(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const headers = new Headers({
      Authorization: `Bearer ${token}`,
    });

    let body: string | undefined;

    if (request.method === "PATCH") {
      headers.set("Content-Type", "application/json");
      body = await request.text();
    }

    const response = await fetch(
      `${backendUrl}/api/users/${id}`,
      {
        method: request.method,
        headers,
        body,
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("User API error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the server." },
      { status: 500 }
    );
  }
}

// GET USER
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  return forwardUserRequest(request, context);
}

// UPDATE USER
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  return forwardUserRequest(request, context);
}

// DELETE USER
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  return forwardUserRequest(request, context);
}
