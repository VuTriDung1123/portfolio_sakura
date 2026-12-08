import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAuthorizedAdminApiRequest } from "@/lib/auth";
import {
  getCorsHeaders,
  isValidPostTag,
  isValidUuidOrId,
  parseSafeImageList,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const MAX_TITLE_LEN = 300;
const MAX_CONTENT_LEN = 100_000;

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
      options?.methods ?? "GET, POST, PUT, DELETE, OPTIONS",
      options?.allowPublicCors ?? false,
    ),
  });
}

function validatePostPayload(
  raw: unknown,
  partial = false,
):
  | {
      ok: true;
      data: {
        titleVi?: string;
        titleEn?: string;
        titleJp?: string;
        contentVi?: string;
        contentEn?: string;
        contentJp?: string;
        tag?: string;
        images?: string;
      };
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Invalid JSON payload" };
  }
  const body = raw as Record<string, unknown>;
  const data: {
    titleVi?: string;
    titleEn?: string;
    titleJp?: string;
    contentVi?: string;
    contentEn?: string;
    contentJp?: string;
    tag?: string;
    images?: string;
  } = {};

  const titleFields = ["titleVi", "titleEn", "titleJp"] as const;
  for (const field of titleFields) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== "string" || body[field].length > MAX_TITLE_LEN) {
        return { ok: false, error: `Invalid ${field}` };
      }
      data[field] = body[field].trim();
    } else if (!partial) {
      data[field] = "";
    }
  }

  const contentFields = ["contentVi", "contentEn", "contentJp"] as const;
  for (const field of contentFields) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== "string" || body[field].length > MAX_CONTENT_LEN) {
        return { ok: false, error: `Invalid ${field}` };
      }
      data[field] = body[field];
    } else if (!partial) {
      data[field] = "";
    }
  }

  if (!partial && !data.titleVi && !data.titleEn && !data.titleJp) {
    return { ok: false, error: "At least one title is required" };
  }

  if (body.tag !== undefined) {
    if (!isValidPostTag(body.tag)) {
      return { ok: false, error: "Invalid post tag" };
    }
    data.tag = body.tag as string;
  } else if (!partial) {
    data.tag = "general";
  }

  if (body.images !== undefined) {
    const safeImages = parseSafeImageList(body.images);
    data.images = JSON.stringify(safeImages);
  } else if (!partial) {
    data.images = "[]";
  }

  return { ok: true, data };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req, "GET, POST, PUT, DELETE, OPTIONS", false),
  });
}

// Public read-only list of posts
export async function GET(req: Request) {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
    });
    return jsonResponse(req, posts, 200, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  } catch (error) {
    console.error("API GET /api/posts error:", error);
    return jsonResponse(req, { error: "Failed to load posts" }, 500, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }
}

// Admin-only: Create post (explicit field allowlist — prevents mass assignment)
export async function POST(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const body = await req.json();
    const validated = validatePostPayload(body, false);
    if (!validated.ok) {
      return jsonResponse(req, { error: validated.error }, 400);
    }

    const newPost = await prisma.post.create({
      data: {
        titleVi: validated.data.titleVi ?? "",
        titleEn: validated.data.titleEn ?? "",
        titleJp: validated.data.titleJp ?? "",
        contentVi: validated.data.contentVi ?? "",
        contentEn: validated.data.contentEn ?? "",
        contentJp: validated.data.contentJp ?? "",
        tag: validated.data.tag ?? "general",
        images: validated.data.images ?? "[]",
      },
    });

    revalidatePath("/");
    revalidatePath("/blog");
    return jsonResponse(req, newPost, 201);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(req, { error: "Malformed JSON body" }, 400);
    }
    console.error("API POST /api/posts error:", error);
    return jsonResponse(req, { error: "Lỗi tạo bài" }, 500);
  }
}

// Admin-only: Update post
export async function PUT(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    if (!isValidUuidOrId(body?.id)) {
      return jsonResponse(req, { error: "Invalid or missing post ID" }, 400);
    }

    const validated = validatePostPayload(body, true);
    if (!validated.ok) {
      return jsonResponse(req, { error: validated.error }, 400);
    }
    if (Object.keys(validated.data).length === 0) {
      return jsonResponse(req, { error: "No updatable fields provided" }, 400);
    }

    const updated = await prisma.post.update({
      where: { id: body.id },
      data: validated.data,
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${body.id}`);
    return jsonResponse(req, updated, 200);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(req, { error: "Malformed JSON body" }, 400);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return jsonResponse(req, { error: "Post not found" }, 404);
    }
    console.error("API PUT /api/posts error:", error);
    return jsonResponse(req, { error: "Lỗi sửa bài" }, 500);
  }
}

// Admin-only: Delete post
export async function DELETE(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!isValidUuidOrId(id)) {
      return jsonResponse(req, { error: "Thiếu hoặc sai định dạng ID" }, 400);
    }

    await prisma.post.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${id}`);
    return jsonResponse(req, { success: true }, 200);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return jsonResponse(req, { error: "Post not found" }, 404);
    }
    console.error("API DELETE /api/posts error:", error);
    return jsonResponse(req, { error: "Lỗi xóa" }, 500);
  }
}
