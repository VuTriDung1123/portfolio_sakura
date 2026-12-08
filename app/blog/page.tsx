import type { Metadata } from "next";
import { getAllPosts, getSectionContent } from "@/lib/actions";
import BlogListClient from "./BlogListClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog & Stories - Vu Tri Dung (Sakura)",
  description:
    "Bài viết, dự án, chứng chỉ và sự kiện của Vũ Trí Dũng (Sakura Portfolio).",
};

export default async function BlogPage() {
  const [posts, configData] = await Promise.all([
    getAllPosts(),
    getSectionContent("global_config"),
  ]);

  let resumeUrl = "";
  if (configData?.contentEn) {
    try {
      const parsed = JSON.parse(configData.contentEn) as { resumeUrl?: string };
      resumeUrl = parsed.resumeUrl || "";
    } catch {}
  }

  return <BlogListClient initialPosts={posts} resumeUrl={resumeUrl} />;
}
