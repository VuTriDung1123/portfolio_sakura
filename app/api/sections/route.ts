import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isAuthorizedAdminApiRequest } from "@/lib/auth";
import {
  ALLOWED_ALL_SECTION_KEYS,
  ALLOWED_PUBLIC_SECTION_KEYS,
  PRIVATE_SECTION_KEYS,
  getCorsHeaders,
  sanitizeSectionPayload,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const MAX_SECTION_CONTENT_LEN = 200_000;

function jsonResponse(
  req: Request,
  data: unknown,
  status = 200,
  options?: { allowPublicCors?: boolean; methods?: string },
) {
  return NextResponse.json(data, {
    status,
    headers: getCorsHeaders(
      req,
      options?.methods ?? "GET, POST, OPTIONS",
      options?.allowPublicCors ?? false,
    ),
  });
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req, "GET, POST, OPTIONS", false),
  });
}

// Public read for allowlisted non-sensitive sections; private sections require admin auth
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key")?.trim();

  if (!key) {
    return jsonResponse(request, { error: "Missing section key" }, 400, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }

  if (PRIVATE_SECTION_KEYS.has(key)) {
    if (!(await isAuthorizedAdminApiRequest(request))) {
      return jsonResponse(request, { error: "Forbidden" }, 403);
    }
  } else if (!ALLOWED_PUBLIC_SECTION_KEYS.has(key)) {
    return jsonResponse(request, { error: "Unknown section key" }, 404, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }

  try {
    const section = await prisma.pageSection.findUnique({
      where: { sectionKey: key },
    });

    const isPublic = ALLOWED_PUBLIC_SECTION_KEYS.has(key);
    return jsonResponse(request, section || {}, 200, {
      allowPublicCors: isPublic,
      methods: "GET, OPTIONS",
    });
  } catch (error) {
    console.error("API GET /api/sections error:", error);
    return jsonResponse(request, { error: "Failed to load section" }, 500);
  }
}

// Admin-only: Upsert page section
export async function POST(request: Request) {
  if (!(await isAuthorizedAdminApiRequest(request))) {
    return jsonResponse(request, { error: "Unauthorized" }, 401);
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const sectionKey =
      typeof body?.sectionKey === "string" ? body.sectionKey.trim() : "";

    if (!sectionKey || !ALLOWED_ALL_SECTION_KEYS.has(sectionKey)) {
      return jsonResponse(request, { error: "Invalid or unsupported sectionKey" }, 400);
    }

    const contentEn = typeof body.contentEn === "string" ? body.contentEn : "";
    const contentVi = typeof body.contentVi === "string" ? body.contentVi : "";
    const contentJp = typeof body.contentJp === "string" ? body.contentJp : "";

    if (
      contentEn.length > MAX_SECTION_CONTENT_LEN ||
      contentVi.length > MAX_SECTION_CONTENT_LEN ||
      contentJp.length > MAX_SECTION_CONTENT_LEN
    ) {
      return jsonResponse(request, { error: "Section content exceeds size limit" }, 400);
    }

    const sanitized = sanitizeSectionPayload(
      sectionKey,
      contentEn,
      contentVi,
      contentJp,
    );
    if (!sanitized.ok) {
      return jsonResponse(request, { error: sanitized.error }, 400);
    }

    const updated = await prisma.pageSection.upsert({
      where: { sectionKey },
      update: {
        contentEn: sanitized.contentEn,
        contentVi: sanitized.contentVi,
        contentJp: sanitized.contentJp,
      },
      create: {
        sectionKey,
        contentEn: sanitized.contentEn,
        contentVi: sanitized.contentVi,
        contentJp: sanitized.contentJp,
      },
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/faq");
    return jsonResponse(request, updated, 200);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(request, { error: "Malformed JSON body" }, 400);
    }
    console.error("API POST /api/sections error:", error);
    return jsonResponse(request, { error: "Failed to save" }, 500);
  }
}
