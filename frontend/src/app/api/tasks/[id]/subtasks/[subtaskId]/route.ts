
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{
    id: string;
    subtaskId: string;
  }>;
};

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value;
}

// PATCH /api/tasks/:id/subtasks/:subtaskId
export async function PATCH(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id, subtaskId } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/subtasks/${subtaskId}`,
      {
        method: "PATCH",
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
    console.error("Update subtask error:", error);

    return NextResponse.json(
      { message: "Failed to update subtask" },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/:id/subtasks/:subtaskId
export async function DELETE(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id, subtaskId } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/subtasks/${subtaskId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    let data: any;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = { message: responseText || "Unexpected backend response" };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Delete subtask error:", error);

    return NextResponse.json(
      { message: "Failed to delete subtask" },
      { status: 500 }
    );
  }
}
