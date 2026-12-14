
import { NextRequest, NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_URL || "http://localhost:4000";

// PATCH - Update team member role
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const { id, userId } = await context.params;
    const body = await request.json();

    const response = await fetch(
      `${backendUrl}/api/teams/${id}/members/${userId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Update team member error:", error);

    return NextResponse.json(
      { message: "Unable to update team member role." },
      { status: 500 }
    );
  }
}

// DELETE - Remove team member
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const { id, userId } = await context.params;

    const response = await fetch(
      `${backendUrl}/api/teams/${id}/members/${userId}`,
      {
        method: "DELETE",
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
    console.error("Remove team member error:", error);

    return NextResponse.json(
      { message: "Unable to remove team member." },
      { status: 500 }
    );
  }
}
