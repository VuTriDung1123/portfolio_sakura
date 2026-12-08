import type { Metadata } from "next";
import { getSectionContent } from "@/lib/actions";
import FaqClient, { type FaqItem } from "./FaqClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ & Contact - Vu Tri Dung (Sakura)",
  description:
    "Câu hỏi thường gặp và form liên hệ trực tiếp với Vũ Trí Dũng.",
};

function parseFaqList(raw: string | undefined | null): FaqItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FaqItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as FaqItem).q === "string" &&
        typeof (item as FaqItem).a === "string",
    );
  } catch {
    return [];
  }
}

export default async function SakuraFaqPage() {
  const data = await getSectionContent("faq_data");

  // Parse each language independently so malformed JSON in one language never wipes the others
  const initialFaq = {
    en: parseFaqList(data?.contentEn),
    vi: parseFaqList(data?.contentVi),
    jp: parseFaqList(data?.contentJp),
  };

  return <FaqClient initialFaq={initialFaq} />;
}
