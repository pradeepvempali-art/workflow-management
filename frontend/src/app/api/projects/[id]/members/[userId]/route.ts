
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{
    id: string;
    userId: string;
  }>;
};

async function forwardMemberRequest(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id, userId } = await context.params;
    const accessToken = request.cookies.get("accessToken")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const headers = new Headers({
      Authorization: `Bearer ${accessToken}`,
    });

    let body: string | undefined;

    if (request.method === "PATCH") {
      headers.set("Content-Type", "application/json");
      body = await request.text();
    }

    const response = await fetch(
      `${backendUrl}/api/projects/${id}/members/${userId}`,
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
    console.error("Project member API error:", error);

    return NextResponse.json(
      { message: "Unable to process project member request" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  return forwardMemberRequest(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  return forwardMemberRequest(request, context);
}
