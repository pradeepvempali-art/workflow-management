
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:4000";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value;
}

function unauthorized() {
  return NextResponse.json(
    { message: "Unauthorized. Please log in again." },
    { status: 401 },
  );
}

// GET: Fetch attachments for a task
export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  const token = await getToken();
  if (!token) return unauthorized();

  const { id } = await params;

  try {
    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );

    const data = await response.text();

    return new Response(data, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Could not connect to the backend." },
      { status: 502 },
    );
  }
}

// POST: Upload an attachment
export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  const token = await getToken();
  if (!token) return unauthorized();

  const { id } = await params;

  try {
    const formData = await request.formData();

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      },
    );

    const data = await response.text();

    return new Response(data, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Could not connect to the backend." },
      { status: 502 },
    );
  }
}
