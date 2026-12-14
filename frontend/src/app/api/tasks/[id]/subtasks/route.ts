
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{ id: string }>;
};

// GET /api/tasks/:id/subtasks
export async function GET(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/subtasks`,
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
    console.error("Get subtasks error:", error);

    return NextResponse.json(
      { message: "Failed to fetch subtasks" },
      { status: 500 }
    );
  }
}

// POST /api/tasks/:id/subtasks
export async function POST(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/subtasks`,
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
    console.error("Create subtask error:", error);

    return NextResponse.json(
      { message: "Failed to create subtask" },
      { status: 500 }
    );
  }
}
