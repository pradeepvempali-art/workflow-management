import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

type Context = {
  params: Promise<{ id: string; attachmentId: string }>;
};

function backendUrl(id: string, attachmentId: string) {
  return `${BACKEND_URL}/api/tasks/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}`;
}

// GET /api/tasks/:id/attachments/:attachmentId  -> download the file
export async function GET(request: NextRequest, { params }: Context) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  try {
    const { id, attachmentId } = await params;
    const response = await fetch(`${backendUrl(id, attachmentId)}/download`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      return NextResponse.json(
        { message: data.message || "Unable to download the file" },
        { status: response.status || 500 },
      );
    }

    // Stream the file through without loading it all into memory
    const headers = new Headers({
      "Content-Type": response.headers.get("content-type") || "application/octet-stream",
      "Content-Disposition": response.headers.get("content-disposition") || "attachment",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });
    const length = response.headers.get("content-length");
    if (length) headers.set("Content-Length", length);

    return new Response(response.body, { status: 200, headers });
  } catch (error) {
    console.error("Download attachment error:", error);
    return NextResponse.json({ message: "Unable to download the file" }, { status: 500 });
  }
}

// DELETE /api/tasks/:id/attachments/:attachmentId
export async function DELETE(request: NextRequest, { params }: Context) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!accessToken) {
    return NextResponse.json({ message: "Please login first" }, { status: 401 });
  }

  try {
    const { id, attachmentId } = await params;
    const response = await fetch(backendUrl(id, attachmentId), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Delete attachment error:", error);
    return NextResponse.json({ message: "Unable to delete the file" }, { status: 500 });
  }
}
