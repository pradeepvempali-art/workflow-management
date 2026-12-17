
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type RouteContext = {
  params: Promise<{
    id: string;
    attachmentId: string;
  }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401 },
    );
  }

  const { id, attachmentId } = await params;

  try {
    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}/download`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { message: "Could not download attachment." },
        { status: response.status },
      );
    }

    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") ||
          "application/octet-stream",
        "Content-Disposition":
          response.headers.get("content-disposition") ||
          "attachment",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Could not connect to backend." },
      { status: 502 },
    );
  }
}
