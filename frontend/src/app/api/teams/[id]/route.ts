
import { NextRequest, NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_URL || "http://localhost:4000";

// PATCH - Update team
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const response = await fetch(`${backendUrl}/api/teams/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Update team error:", error);

    return NextResponse.json(
      { message: "Unable to update team." },
      { status: 500 }
    );
  }
}

// DELETE - Delete team
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const response = await fetch(`${backendUrl}/api/teams/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Delete team error:", error);

    return NextResponse.json(
      { message: "Unable to delete team." },
      { status: 500 }
    );
  }
}
