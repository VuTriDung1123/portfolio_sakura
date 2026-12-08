import type { Metadata } from "next";
import { getPostById, getSectionContent } from "@/lib/actions";
import BlogPostClient from "./BlogPostClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostById(id);

  if (!post) {
    return {
      title: "Post Not Found - Sakura Portfolio",
    };
  }

  const title = post.titleEn || post.titleVi || post.titleJp || "Blog Post";
  const rawBody = post.contentEn || post.contentVi || post.contentJp || "";
  const description = rawBody.replace(/[#*_`>\[\]()]/g, "").slice(0, 160).trim();

  return {
    title: `${title} - Vu Tri Dung`,
    description: description || `Bài viết ${title} trên Sakura Portfolio.`,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [post, configData] = await Promise.all([
    getPostById(id),
    getSectionContent("global_config"),
  ]);

  let resumeUrl = "";
  if (configData?.contentEn) {
    try {
      const parsed = JSON.parse(configData.contentEn) as { resumeUrl?: string };
      resumeUrl = parsed.resumeUrl || "";
    } catch {}
  }

  return <BlogPostClient post={post} resumeUrl={resumeUrl} />;
}
