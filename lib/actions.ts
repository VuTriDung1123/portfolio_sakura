"use server";

import prisma from "./prisma";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { PageSection } from "@prisma/client";
import { getAdminSession, requireAdminSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  ALLOWED_ALL_SECTION_KEYS,
  ALLOWED_GUESTBOOK_ICONS,
  ALLOWED_PUBLIC_SECTION_KEYS,
  GUESTBOOK_MAX_COLS,
  GUESTBOOK_MAX_ROWS,
  PRIVATE_SECTION_KEYS,
  getFormString,
  isValidLang,
  isValidPostTag,
  isValidUuidOrId,
  parseSafeImageList,
  sanitizeSectionPayload,
} from "@/lib/security";

const MAX_TITLE_LEN = 300;
const MAX_CONTENT_LEN = 100_000;
const MAX_SECTION_LEN = 200_000;
const MAX_GUESTBOOK_NAME_LEN = 25;
const MAX_GUESTBOOK_MSG_LEN = 150;

const VISIT_RATE_LIMIT = { windowMs: 60 * 60 * 1000, maxRequests: 30 };
const GUESTBOOK_RATE_LIMIT = { windowMs: 15 * 60 * 1000, maxRequests: 5 };

async function verifyAuth() {
  await requireAdminSession();
}

function revalidateContentPaths(postId?: string) {
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/faq");
  if (postId) {
    revalidatePath(`/blog/${postId}`);
  }
}

// --- 1. BLOG MANAGER (3 LANGUAGES) ---
export async function createPost(formData: FormData) {
  await verifyAuth();

  const titleVi = (getFormString(formData, "titleVi", MAX_TITLE_LEN) ?? "").trim();
  const titleEn = (getFormString(formData, "titleEn", MAX_TITLE_LEN) ?? "").trim();
  const titleJp = (getFormString(formData, "titleJp", MAX_TITLE_LEN) ?? "").trim();
  const contentVi = getFormString(formData, "contentVi", MAX_CONTENT_LEN);
  const contentEn = getFormString(formData, "contentEn", MAX_CONTENT_LEN);
  const contentJp = getFormString(formData, "contentJp", MAX_CONTENT_LEN);
  const rawTag = (getFormString(formData, "tag", 64) ?? "general").trim();
  const rawImages = getFormString(formData, "images", 50_000) ?? "[]";

  if (!titleVi && !titleEn && !titleJp) {
    return { success: false, error: "Cần nhập ít nhất một tiêu đề." };
  }
  if (contentVi === null || contentEn === null || contentJp === null) {
    return { success: false, error: "Nội dung bài viết vượt quá giới hạn." };
  }
  if (!isValidPostTag(rawTag)) {
    return { success: false, error: "Tag bài viết không hợp lệ." };
  }

  const safeImages = JSON.stringify(parseSafeImageList(rawImages));

  try {
    await prisma.post.create({
      data: {
        titleVi,
        titleEn,
        titleJp,
        contentVi,
        contentEn,
        contentJp,
        tag: rawTag,
        images: safeImages,
      },
    });
    revalidateContentPaths();
    return { success: true };
  } catch (error) {
    console.error("Create post error:", error);
    return { success: false, error: "Không thể tạo bài viết." };
  }
}

export async function updatePost(formData: FormData) {
  await verifyAuth();

  const id = getFormString(formData, "id", 128);
  if (!isValidUuidOrId(id)) {
    return { success: false, error: "ID bài viết không hợp lệ." };
  }

  const titleVi = (getFormString(formData, "titleVi", MAX_TITLE_LEN) ?? "").trim();
  const titleEn = (getFormString(formData, "titleEn", MAX_TITLE_LEN) ?? "").trim();
  const titleJp = (getFormString(formData, "titleJp", MAX_TITLE_LEN) ?? "").trim();
  const contentVi = getFormString(formData, "contentVi", MAX_CONTENT_LEN);
  const contentEn = getFormString(formData, "contentEn", MAX_CONTENT_LEN);
  const contentJp = getFormString(formData, "contentJp", MAX_CONTENT_LEN);
  const rawTag = (getFormString(formData, "tag", 64) ?? "general").trim();
  const rawImages = getFormString(formData, "images", 50_000) ?? "[]";

  if (!titleVi && !titleEn && !titleJp) {
    return { success: false, error: "Cần nhập ít nhất một tiêu đề." };
  }
  if (contentVi === null || contentEn === null || contentJp === null) {
    return { success: false, error: "Nội dung bài viết vượt quá giới hạn." };
  }
  if (!isValidPostTag(rawTag)) {
    return { success: false, error: "Tag bài viết không hợp lệ." };
  }

  const safeImages = JSON.stringify(parseSafeImageList(rawImages));

  try {
    await prisma.post.update({
      where: { id },
      data: {
        titleVi,
        titleEn,
        titleJp,
        contentVi,
        contentEn,
        contentJp,
        tag: rawTag,
        images: safeImages,
      },
    });
    revalidateContentPaths(id);
    return { success: true };
  } catch (error) {
    console.error("Update post error:", error);
    return { success: false, error: "Không thể cập nhật bài viết." };
  }
}

export async function deletePost(id: string) {
  await verifyAuth();
  if (!isValidUuidOrId(id)) {
    return { success: false, error: "ID bài viết không hợp lệ." };
  }

  try {
    await prisma.post.delete({ where: { id } });
    revalidateContentPaths(id);
    return { success: true };
  } catch (error) {
    console.error("Delete post error:", error);
    return { success: false, error: "Không thể xóa bài viết." };
  }
}

export async function getAllPosts() {
  try {
    return await prisma.post.findMany({ orderBy: { createdAt: "desc" } });
  } catch {
    return [];
  }
}

export async function getPostsByTag(tag: string) {
  if (!isValidPostTag(tag)) return [];
  try {
    return await prisma.post.findMany({
      where: { tag },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    return [];
  }
}

export async function getPostById(id: string) {
  if (!isValidUuidOrId(id)) return null;
  try {
    return await prisma.post.findUnique({ where: { id } });
  } catch {
    return null;
  }
}

// --- 2. SECTION CONTENT MANAGER ---
export async function getSectionContent(key: string) {
  if (typeof key !== "string" || !key.trim()) return null;
  const cleanKey = key.trim();

  if (PRIVATE_SECTION_KEYS.has(cleanKey)) {
    const session = await getAdminSession();
    if (!session) return null;
  } else if (!ALLOWED_PUBLIC_SECTION_KEYS.has(cleanKey)) {
    return null;
  }

  try {
    return await prisma.pageSection.findUnique({ where: { sectionKey: cleanKey } });
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function saveSectionContent(formData: FormData) {
  await verifyAuth();

  const sectionKey = (getFormString(formData, "sectionKey", 64) ?? "").trim();
  if (!sectionKey || !ALLOWED_ALL_SECTION_KEYS.has(sectionKey)) {
    return { success: false, error: "sectionKey không hợp lệ." };
  }

  const contentEn = getFormString(formData, "contentEn", MAX_SECTION_LEN) ?? "";
  const contentVi = getFormString(formData, "contentVi", MAX_SECTION_LEN) ?? "";
  const contentJp = getFormString(formData, "contentJp", MAX_SECTION_LEN) ?? "";

  const sanitized = sanitizeSectionPayload(
    sectionKey,
    contentEn,
    contentVi,
    contentJp,
  );
  if (!sanitized.ok) {
    return { success: false, error: sanitized.error };
  }

  try {
    await prisma.pageSection.upsert({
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
    revalidateContentPaths();
    return { success: true };
  } catch (error) {
    console.error("Save section error:", error);
    return { success: false, error: "Lưu dữ liệu thất bại." };
  }
}

// --- 3. ANALYTICS (TRACKING) ---
export async function trackVisit(lang: string) {
  try {
    const reqHeaders = await headers();
    const ip = getClientIp(reqHeaders);
    const rate = checkRateLimit(`visit:${ip}`, VISIT_RATE_LIMIT);
    if (!rate.allowed) return;

    const safeLang = isValidLang(lang) ? lang : "en";
    const serverUserAgent = (reqHeaders.get("user-agent") || "unknown")
      .replace(/\0/g, "")
      .slice(0, 300);

    await prisma.visit.create({
      data: {
        lang: safeLang,
        userAgent: serverUserAgent,
      },
    });
  } catch (error) {
    console.error("Tracking error:", error);
  }
}

export async function getAnalyticsData() {
  await verifyAuth();
  try {
    const [totalVisits, groupedLangs, chatLogs] = await Promise.all([
      prisma.visit.count(),
      prisma.visit.groupBy({
        by: ["lang"],
        _count: { lang: true },
      }),
      prisma.chatLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const langCounts: Record<string, number> = { vi: 0, en: 0, jp: 0 };
    for (const row of groupedLangs) {
      langCounts[row.lang] = row._count.lang;
    }

    return { totalVisits, langCounts, chatLogs };
  } catch (error) {
    console.error("Fetch analytics error:", error);
    return {
      totalVisits: 0,
      langCounts: { vi: 0, en: 0, jp: 0 },
      chatLogs: [],
    };
  }
}

// --- 4. GUESTBOOK (EMA BOARD) ---
export async function getGuestbookEntries() {
  try {
    return await prisma.guestbook.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  } catch (error) {
    console.error("Guestbook fetch error:", error);
    return [];
  }
}

export async function addGuestbookEntry(formData: FormData) {
  const reqHeaders = await headers();
  const ip = getClientIp(reqHeaders);
  const rate = checkRateLimit(`guestbook:${ip}`, GUESTBOOK_RATE_LIMIT);
  if (!rate.allowed) {
    return {
      success: false,
      error: `Bạn gửi quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSeconds} giây.`,
    };
  }

  const rawName = getFormString(formData, "name", MAX_GUESTBOOK_NAME_LEN * 2);
  const rawMessage = getFormString(formData, "message", MAX_GUESTBOOK_MSG_LEN * 2);
  const rawIcon = getFormString(formData, "icon", 16);
  const rawRow = getFormString(formData, "row", 8) ?? "0";
  const rawCol = getFormString(formData, "col", 8) ?? "0";

  const name = (rawName ?? "").replace(/\0/g, "").trim();
  const message = (rawMessage ?? "").replace(/\0/g, "").trim();
  const icon = (rawIcon ?? "").trim();

  if (!name || name.length > MAX_GUESTBOOK_NAME_LEN) {
    return {
      success: false,
      error: `Tên phải từ 1 đến ${MAX_GUESTBOOK_NAME_LEN} ký tự.`,
    };
  }
  if (!message || message.length > MAX_GUESTBOOK_MSG_LEN) {
    return {
      success: false,
      error: `Lời nhắn phải từ 1 đến ${MAX_GUESTBOOK_MSG_LEN} ký tự.`,
    };
  }
  if (!(ALLOWED_GUESTBOOK_ICONS as readonly string[]).includes(icon)) {
    return { success: false, error: "Biểu tượng không hợp lệ." };
  }

  const row = Number.parseInt(rawRow, 10);
  const col = Number.parseInt(rawCol, 10);
  if (
    !Number.isInteger(row) ||
    row < 0 ||
    row >= GUESTBOOK_MAX_ROWS ||
    !Number.isInteger(col) ||
    col < 0 ||
    col >= GUESTBOOK_MAX_COLS
  ) {
    return { success: false, error: "Vị trí treo thẻ không hợp lệ." };
  }

  try {
    await prisma.guestbook.create({
      data: { name, message, icon, row, col },
    });
    revalidatePath("/");
    revalidatePath("/guestbook");
    return { success: true };
  } catch (error) {
    console.error("Guestbook add error:", error);
    return { success: false, error: "Không thể lưu lời nhắn. Vui lòng thử lại." };
  }
}

export async function deleteGuestbookEntry(id: string) {
  await verifyAuth();
  if (!isValidUuidOrId(id)) {
    return { success: false, error: "ID không hợp lệ." };
  }
  try {
    await prisma.guestbook.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/guestbook");
    return { success: true };
  } catch (error) {
    console.error("Guestbook delete error:", error);
    return { success: false, error: "Không thể xóa thẻ lưu bút." };
  }
}

// --- 5. OPTIMIZED BULK FETCH (lightweight select — omits Markdown bodies on homepage) ---
export async function getHomePageData() {
  try {
    const [allPosts, pageSections] = await Promise.all([
      prisma.post.findMany({
        select: {
          id: true,
          titleVi: true,
          titleEn: true,
          titleJp: true,
          tag: true,
          images: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.pageSection.findMany({
        where: {
          sectionKey: { in: Array.from(ALLOWED_PUBLIC_SECTION_KEYS) },
        },
      }),
    ]);

    const dynamicSections = pageSections.reduce(
      (acc, section) => {
        acc[section.sectionKey] = section;
        return acc;
      },
      {} as Record<string, PageSection>,
    );

    return {
      dbUniProjects: allPosts.filter((p) => p.tag === "uni_projects"),
      dbPersonalProjects: allPosts.filter((p) => p.tag === "personal_projects"),
      dbItEvents: allPosts.filter((p) => p.tag === "it_events"),
      dbOtherEvents: allPosts.filter((p) => p.tag === "other_events"),
      dbLangCerts: allPosts.filter((p) => p.tag === "lang_certs"),
      dbTechCerts: allPosts.filter((p) => p.tag === "tech_certs"),
      dbOtherCerts: allPosts.filter((p) => p.tag === "other_certs"),
      dbAchievements: allPosts.filter((p) => p.tag === "achievements"),
      latestPosts: allPosts.slice(0, 6),
      dynamicSections,
    };
  } catch (error) {
    console.error("Failed to fetch home page data:", error);
    return null;
  }
}
