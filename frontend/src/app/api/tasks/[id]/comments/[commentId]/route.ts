
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{
    id: string;
    commentId: string;
  }>;
};

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value;
}

async function parseResponse(response: Response) {
  const responseText = await response.text();

  try {
    return responseText ? JSON.parse(responseText) : {};
  } catch {
    return {
      message: responseText || "Unexpected backend response",
    };
  }
}

// PATCH /api/tasks/:id/comments/:commentId
export async function PATCH(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id, commentId } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/comments/${commentId}`,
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

    const data = await parseResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Update comment API error:", error);

    return NextResponse.json(
      { message: "Failed to update comment" },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/:id/comments/:commentId
export async function DELETE(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id, commentId } = await params;
    const accessToken = await getToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${id}/comments/${commentId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const data = await parseResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Delete comment API error:", error);

    return NextResponse.json(
      { message: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
