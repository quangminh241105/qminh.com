import path from "node:path";
import { openUploadedFile } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogv": "video/ogg",
  ".ogg": "video/ogg",
  ".mov": "video/quicktime",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

type RouteContext = { params: Promise<{ path: string[] }> };

async function serve(request: Request, { params }: RouteContext, headOnly: boolean): Promise<Response> {
  const { path: segments } = await params;

  try {
    const file = await openUploadedFile(segments, { range: request.headers.get("range"), headOnly });
    if (!file) return new Response("Invalid upload path", { status: 400 });
    if (file.status === "not-found") return new Response("Not found", { status: 404 });
    if (file.status === "bad-range") return new Response("Range not satisfiable", { status: 416 });

    // Next.js does not cancel the body when the visitor left before it was sent.
    if (request.signal.aborted) {
      await file.body?.cancel();
      return new Response(null, { status: 499 });
    }

    const extension = path.extname(segments[segments.length - 1]).toLowerCase();
    return new Response(file.body, {
      // Browsers need partial responses to seek in videos, and Safari to play them at all.
      status: file.contentRange ? 206 : 200,
      headers: {
        "Content-Type": CONTENT_TYPES[extension] || "application/octet-stream",
        "Content-Length": String(file.size),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(file.contentRange ? { "Content-Range": file.contentRange } : {}),
      },
    });
  } catch (error) {
    console.error("[uploads] Failed to serve file:", error);
    return new Response("Unable to read upload", { status: 500 });
  }
}

export function GET(request: Request, context: RouteContext) {
  return serve(request, context, false);
}

export function HEAD(request: Request, context: RouteContext) {
  return serve(request, context, true);
}
