import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{ id: string }>;
};

async function readJson(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || "Unexpected backend response" };
  }
}

// GET /api/tasks/:id/attachments  -> list of files
export async function GET(request: NextRequest, { params }: Context) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    return NextResponse.json(await readJson(response), { status: response.status });
  } catch (error) {
    console.error("Load attachments error:", error);
    return NextResponse.json({ message: "Unable to load attachments" }, { status: 500 });
  }
}

// POST /api/tasks/:id/attachments  -> upload one file (form field "file")
export async function POST(request: NextRequest, { params }: Context) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const incoming = await request.formData();
    const file = incoming.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "Please choose a file to upload" }, { status: 400 });
    }

    // Send only the file on to the backend
    const formData = new FormData();
    formData.append("file", file, file.name);

    const response = await fetch(
      `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
        cache: "no-store",
      },
    );

    return NextResponse.json(await readJson(response), { status: response.status });
  } catch (error) {
    console.error("Upload attachment error:", error);
    return NextResponse.json({ message: "Unable to upload the file" }, { status: 500 });
  }
}
