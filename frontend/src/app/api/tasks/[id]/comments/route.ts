
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value;
}

// POST /api/tasks/:id/comments
export async function POST(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/comments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Create comment error:", error);

    return NextResponse.json(
      { message: "Failed to create comment" },
      { status: 500 }
    );
  }
}

// GET /api/tasks/:id/comments
export async function GET(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/comments`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Load comments error:", error);

    return NextResponse.json(
      { message: "Failed to load comments" },
      { status: 500 }
    );
  }
}
