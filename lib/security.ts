export const ALLOWED_LANGS = ["en", "vi", "jp"] as const;
export type ValidLang = (typeof ALLOWED_LANGS)[number];

export const ALLOWED_POST_TAGS = [
  "my_confessions",
  "uni_projects",
  "personal_projects",
  "achievements",
  "it_events",
  "other_events",
  "lang_certs",
  "tech_certs",
  "other_certs",
  "general",
] as const;

export const ALLOWED_PUBLIC_SECTION_KEYS = new Set<string>([
  "global_config",
  "hero",
  "about",
  "profile",
  "career",
  "skills",
  "experience",
  "contact",
  "faq_data",
]);

export const PRIVATE_SECTION_KEYS = new Set<string>(["ai_config"]);

export const ALLOWED_ALL_SECTION_KEYS = new Set<string>([
  ...ALLOWED_PUBLIC_SECTION_KEYS,
  ...PRIVATE_SECTION_KEYS,
]);

export const SAKURA_GUESTBOOK_ICONS = [
  "🌸",
  "🍡",
  "🦊",
  "⛩️",
  "🍵",
  "🎐",
  "🎋",
  "🎎",
  "🎏",
  "🍣",
] as const;

export const HACKER_GUESTBOOK_ICONS = [
  "👾",
  "💀",
  "⚡",
  "🔐",
  "🖥️",
  "🤖",
  "🛰️",
  "📡",
  "🟢",
  "🔥",
] as const;

// Shared icon superset with hacker-portfolio (same PostgreSQL Guestbook table)
export const ALLOWED_GUESTBOOK_ICONS = [
  ...SAKURA_GUESTBOOK_ICONS,
  ...HACKER_GUESTBOOK_ICONS,
] as const;

export const GUESTBOOK_MAX_ROWS = 7;
export const GUESTBOOK_MAX_COLS = 10;

export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // 4 MB

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set<string>([
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".txt",
  ".md",
  ".csv",
  ".doc",
  ".docx",
]);

export const ALLOWED_ATTACHMENT_MIMES = new Set<string>([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "", // Some browsers omit MIME for .md/.txt; extension check still enforces safety
]);

export const DEFAULT_ALLOWED_IMAGE_HOSTS = [
  "i.imgur.com",
  "res.cloudinary.com",
  "images.unsplash.com",
  "avatars.githubusercontent.com",
  "raw.githubusercontent.com",
  "lh3.googleusercontent.com",
  "placehold.co",
] as const;

export function isValidLang(value: unknown): value is ValidLang {
  return typeof value === "string" && (ALLOWED_LANGS as readonly string[]).includes(value);
}

export function isValidPostTag(value: unknown): boolean {
  return (
    typeof value === "string" &&
    (ALLOWED_POST_TAGS as readonly string[]).includes(value)
  );
}

export function isValidUuidOrId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= 128 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function stripCrlf(value: string): string {
  return value.replace(/[\r\n\0]+/g, " ").trim();
}

/**
 * Strictly validates that input is a single, plain email address (no commas,
 * semicolons, comments, angle brackets, display names, or CRLF).
 */
export function isSingleValidEmail(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  if (/[\r\n\0,;<>()[\]\\"\s]/.test(trimmed)) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(
    trimmed,
  );
}

export function sanitizeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      Boolean(parsed.hostname)
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  // Allow clean site-relative paths (e.g. /pictures/VuTriDung.jpg) but reject protocol-relative //
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !/[\r\n\0\\]/.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

export function isNextImageOptimizableSrc(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const parsed = new URL(src);
    if (parsed.protocol !== "https:") return false;
    return (DEFAULT_ALLOWED_IMAGE_HOSTS as readonly string[]).includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function parseSafeImageList(raw: unknown, maxItems = 30): string[] {
  let items: unknown[] = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      return [];
    }
  }
  const safe: string[] = [];
  for (const item of items) {
    if (safe.length >= maxItems) break;
    const clean = sanitizeImageUrl(item);
    if (clean) safe.push(clean);
  }
  return safe;
}

export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() || "attachment";
  const cleaned = base
    .replace(/[\r\n\0<>:"|?*]+/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return (cleaned || "attachment").slice(0, 120);
}

export function validateAttachmentFile(
  file: File,
): { ok: true; filename: string; ext: string } | { ok: false; error: string } {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return { ok: false, error: "File đính kèm quá lớn (tối đa 4MB)." };
  }
  const filename = sanitizeFilename(file.name);
  const dotIdx = filename.lastIndexOf(".");
  const ext = dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : "";
  if (!ext || !ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error:
        "Định dạng file không được hỗ trợ. Chỉ chấp nhận: PDF, ảnh (PNG/JPG/WEBP/GIF), TXT, MD, CSV, DOC, DOCX.",
    };
  }
  const mime = (file.type || "").toLowerCase().trim();
  if (!ALLOWED_ATTACHMENT_MIMES.has(mime)) {
    return { ok: false, error: "Loại MIME của file đính kèm không hợp lệ." };
  }
  return { ok: true, filename, ext };
}

/**
 * Verifies file signature (magic bytes) against the declared extension to block
 * disguised uploads (synced with hacker-portfolio).
 */
export function matchesAttachmentMagicBytes(ext: string, buf: Buffer): boolean {
  if (ext === ".txt" || ext === ".md" || ext === ".csv") {
    return !buf.includes(0x00);
  }
  if (buf.length < 4) return false;
  switch (ext) {
    case ".pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".gif": {
      const hdr = buf.subarray(0, 6).toString("ascii");
      return hdr === "GIF87a" || hdr === "GIF89a";
    }
    case ".webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".docx":
      return buf[0] === 0x50 && buf[1] === 0x4b;
    case ".doc":
      return (
        buf[0] === 0xd0 &&
        buf[1] === 0xcf &&
        buf[2] === 0x11 &&
        buf[3] === 0xe0
      );
    default:
      return false;
  }
}

export function getFormString(
  formData: FormData,
  key: string,
  maxLength: number,
): string | null {
  const val = formData.get(key);
  if (typeof val !== "string") return null;
  if (val.length > maxLength) return null;
  return val;
}

export function getCorsHeaders(
  req: Request,
  methods: string,
  allowPublicOrigin = false,
): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowedOrigins = (process.env.ALLOWED_CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };

  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (allowPublicOrigin) {
    headers["Access-Control-Allow-Origin"] = "*";
  }

  return headers;
}

export function sanitizeSectionPayload(
  sectionKey: string,
  contentEn: string,
  contentVi: string,
  contentJp: string,
):
  | { ok: true; contentEn: string; contentVi: string; contentJp: string }
  | { ok: false; error: string } {
  if (sectionKey === "global_config") {
    try {
      const parsed = JSON.parse(contentEn || "{}") as Record<string, unknown>;
      const rawResume =
        typeof parsed.resumeUrl === "string" ? parsed.resumeUrl.trim() : "";
      const safeResume = rawResume ? sanitizeExternalUrl(rawResume) : "";
      if (rawResume && !safeResume) {
        return { ok: false, error: "resumeUrl must be a valid http(s) URL" };
      }
      const clean = JSON.stringify({
        resumeUrl: safeResume || "",
        isOpenForWork: Boolean(parsed.isOpenForWork ?? true),
      });
      return { ok: true, contentEn: clean, contentVi: "", contentJp: "" };
    } catch {
      return { ok: false, error: "Invalid JSON for global_config" };
    }
  }

  if (sectionKey === "hero") {
    const cleanHero = (raw: string): string | null => {
      try {
        const parsed = JSON.parse(raw || "{}") as Record<string, unknown>;
        const rawAvatar =
          typeof parsed.avatarUrl === "string" ? parsed.avatarUrl.trim() : "";
        if (rawAvatar && !sanitizeImageUrl(rawAvatar)) {
          return null;
        }
        return JSON.stringify({
          ...parsed,
          avatarUrl: rawAvatar ? sanitizeImageUrl(rawAvatar) : "",
        });
      } catch {
        return null;
      }
    };
    const en = cleanHero(contentEn);
    const vi = cleanHero(contentVi);
    const jp = cleanHero(contentJp);
    if (en === null || vi === null || jp === null) {
      return { ok: false, error: "Invalid JSON or avatarUrl in hero section" };
    }
    return { ok: true, contentEn: en, contentVi: vi, contentJp: jp };
  }

  return { ok: true, contentEn, contentVi, contentJp };
}

