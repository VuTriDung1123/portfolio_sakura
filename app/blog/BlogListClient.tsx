"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";

import SakuraFalling from "@/components/SakuraFalling";
import SakuraNav from "@/components/SakuraNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { translations, Lang } from "@/lib/data";
import { formatDateStable } from "@/lib/format";
import { isValidLang, sanitizeImageUrl } from "@/lib/security";

export type BlogListPost = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  images: string;
  createdAt: Date | string;
  tag?: string | null;
  contentVi?: string | null;
  contentEn?: string | null;
  contentJp?: string | null;
};

const ALL_TAGS = [
  { value: "ALL", label: "All Stories" },
  { value: "my_confessions", label: "Confessions" },
  { value: "uni_projects", label: "Uni Projects" },
  { value: "personal_projects", label: "Personal Code" },
  { value: "achievements", label: "Achievements" },
  { value: "it_events", label: "IT Events" },
  { value: "other_events", label: "Other Events" },
  { value: "lang_certs", label: "Language Certs" },
  { value: "tech_certs", label: "Tech Certs" },
  { value: "other_certs", label: "Other Certs" },
] as const;

export default function BlogListClient({
  initialPosts,
  resumeUrl,
}: {
  initialPosts: BlogListPost[];
  resumeUrl?: string;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const t = translations[currentLang];

  useEffect(() => {
    const savedLang = localStorage.getItem("sakura_lang");
    if (isValidLang(savedLang) && savedLang !== "en") {
      const timer = setTimeout(() => setCurrentLang(savedLang), 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleSetLanguage = (lang: Lang) => {
    setCurrentLang(lang);
    localStorage.setItem("sakura_lang", lang);
  };

  const getFontFamily = (lang: Lang) => {
    if (lang === "vi") return "var(--font-noto-serif), serif";
    if (lang === "jp") return "var(--font-noto-serif-jp), serif";
    return "var(--font-noto-sans), sans-serif";
  };

  const getTrans = (key: string) => {
    if (currentLang === "vi") {
      if (key === "search_ph") return "🔍 Tìm kiếm bài viết theo tiêu đề hoặc nội dung...";
      if (key === "sort_new") return "⌚ Mới nhất";
      if (key === "sort_old") return "⌛ Cũ nhất";
      if (key === "no_result")
        return `Không tìm thấy bài viết nào phù hợp${search ? ` với "${search}"` : ""} 🍃`;
      if (key === "reset_btn") return "Xóa bộ lọc & Thử lại";
      if (key === "read_more") return "Đọc tiếp →";
    } else if (currentLang === "jp") {
      if (key === "search_ph") return "🔍 タイトルまたは内容で記事を検索...";
      if (key === "sort_new") return "⌚ 最新順";
      if (key === "sort_old") return "⌛ 古い順";
      if (key === "no_result")
        return `${search ? `「${search}」に` : ""}一致する記事は見つかりませんでした 🍃`;
      if (key === "reset_btn") return "フィルターをリセット";
      if (key === "read_more") return "続きを読む →";
    }
    if (key === "search_ph") return "🔍 Search posts by title or content...";
    if (key === "sort_new") return "⌚ Newest First";
    if (key === "sort_old") return "⌛ Oldest First";
    if (key === "no_result")
      return `No posts found${search ? ` matching "${search}"` : ""} 🍃`;
    if (key === "reset_btn") return "Clear Filter & Try Again";
    if (key === "read_more") return "Read More →";
    return key;
  };

  const getTitle = (p: BlogListPost) => {
    const title =
      currentLang === "vi"
        ? p.titleVi
        : currentLang === "jp"
          ? p.titleJp
          : p.titleEn;
    return title || p.titleVi || p.titleEn || "Untitled 🌸";
  };

  const filteredPosts = useMemo(() => {
    let result = [...initialPosts];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          (p.titleEn || "").toLowerCase().includes(q) ||
          (p.titleVi || "").toLowerCase().includes(q) ||
          (p.titleJp || "").toLowerCase().includes(q) ||
          (p.contentEn || "").toLowerCase().includes(q) ||
          (p.contentVi || "").toLowerCase().includes(q) ||
          (p.contentJp || "").toLowerCase().includes(q),
      );
    }
    if (selectedTag !== "ALL") {
      result = result.filter((p) => p.tag === selectedTag);
    }
    result.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [initialPosts, search, selectedTag, sortOrder]);

  const getCover = (json: string) => {
    const fallback =
      "https://placehold.co/600x400/ffc0cb/ffffff?text=Sakura+Blog";
    try {
      const arr: unknown = JSON.parse(json);
      if (Array.isArray(arr) && arr.length > 0) {
        return sanitizeImageUrl(arr[0]) || fallback;
      }
      return fallback;
    } catch {
      return fallback;
    }
  };

  return (
    <>
      <main
        style={{
          fontFamily: getFontFamily(currentLang),
          background: "#fff0f5",
          minHeight: "100vh",
        }}
      >
        <SakuraFalling />
        <SakuraNav
          t={t}
          currentLang={currentLang}
          setCurrentLang={handleSetLanguage}
          resumeUrl={resumeUrl}
        />

        <div
          className="container"
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            paddingTop: "120px",
            paddingBottom: "50px",
            paddingLeft: "20px",
            paddingRight: "20px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <h1
              className="section-title"
              style={{
                marginBottom: "10px",
                fontSize: "2.5rem",
                color: "#ff69b4",
              }}
            >
              <span>🌸 {t.nav_blog || "Blog & Stories"} 🌸</span>
            </h1>
            <p
              style={{
                color: "#8d6e63",
                fontSize: "1.1rem",
                fontStyle: "italic",
              }}
            >
              {currentLang === "vi"
                ? '"Code là thơ, viết bằng logic."'
                : currentLang === "jp"
                  ? "「コードは論理で書かれた詩である。」"
                  : '"Code is poetry, written by logic."'}
            </p>
          </div>

          <div
            className="glass-box"
            style={{
              marginBottom: "40px",
              padding: "20px",
              background: "rgba(255,255,255,0.9)",
              borderRadius: "25px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "15px",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ flex: 1, minWidth: "240px", position: "relative" }}>
                <input
                  type="text"
                  placeholder={getTrans("search_ph")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 20px",
                    borderRadius: "50px",
                    border: "2px solid #ffc1e3",
                    outline: "none",
                    color: "#5d4037",
                    background: "white",
                    fontSize: "0.95rem",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === "newest" ? "oldest" : "newest",
                  )
                }
                style={{
                  padding: "10px 20px",
                  borderRadius: "50px",
                  background: "white",
                  border: "2px solid #ffb7b2",
                  color: "#ff69b4",
                  fontWeight: "bold",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  transition: "0.3s",
                  fontFamily: "inherit",
                }}
                onMouseOver={(e) =>
                  (e.currentTarget.style.background = "#fff0f5")
                }
                onMouseOut={(e) => (e.currentTarget.style.background = "white")}
              >
                {sortOrder === "newest"
                  ? getTrans("sort_new")
                  : getTrans("sort_old")}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                justifyContent: "center",
              }}
            >
              {ALL_TAGS.map((tag) => (
                <button
                  type="button"
                  key={tag.value}
                  onClick={() => setSelectedTag(tag.value)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "20px",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    fontWeight: "bold",
                    transition: "all 0.3s",
                    background:
                      selectedTag === tag.value ? "#ff69b4" : "#ffe4e1",
                    color: selectedTag === tag.value ? "white" : "#8d6e63",
                    boxShadow:
                      selectedTag === tag.value
                        ? "0 4px 10px rgba(255,105,180,0.4)"
                        : "none",
                    transform:
                      selectedTag === tag.value ? "scale(1.05)" : "scale(1)",
                    fontFamily: "inherit",
                  }}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
              gap: "30px",
            }}
          >
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.id}`}
                  style={{ display: "block", textDecoration: "none" }}
                >
                  <div
                    className="glass-box"
                    style={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      padding: 0,
                      overflow: "hidden",
                      transition: "0.3s",
                      background: "white",
                      border: "1px solid white",
                    }}
                  >
                    <div
                      style={{
                        height: "200px",
                        overflow: "hidden",
                        position: "relative",
                        borderBottom: "1px solid #fff0f5",
                      }}
                    >
                      <img
                        src={getCover(post.images)}
                        alt={getTitle(post)}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          transition: "transform 0.5s",
                        }}
                        onMouseOver={(e) =>
                          (e.currentTarget.style.transform = "scale(1.1)")
                        }
                        onMouseOut={(e) =>
                          (e.currentTarget.style.transform = "scale(1)")
                        }
                      />
                    </div>

                    <div
                      style={{
                        padding: "25px",
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "#ff69b4",
                          fontWeight: "bold",
                          textTransform: "uppercase",
                          marginBottom: "8px",
                          letterSpacing: "1px",
                        }}
                      >
                        {ALL_TAGS.find((item) => item.value === post.tag)
                          ?.label ||
                          post.tag ||
                          "Story"}
                      </span>
                      <h3
                        style={{
                          fontSize: "1.25rem",
                          color: "#5d4037",
                          marginBottom: "10px",
                          lineHeight: "1.4",
                          fontWeight: "bold",
                        }}
                      >
                        {getTitle(post)}
                      </h3>
                      <div
                        style={{
                          marginTop: "auto",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "0.85rem",
                          color: "#aaa",
                          borderTop: "1px dashed #eee",
                          paddingTop: "15px",
                        }}
                      >
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          📅 {formatDateStable(post.createdAt, currentLang)}
                        </span>
                        <span
                          style={{
                            color: "#ff69b4",
                            fontWeight: "bold",
                            fontSize: "0.9rem",
                          }}
                        >
                          {getTrans("read_more")}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div
                style={{
                  textAlign: "center",
                  gridColumn: "1 / -1",
                  padding: "60px",
                  background: "rgba(255,255,255,0.6)",
                  borderRadius: "25px",
                  border: "2px dashed #ffc1e3",
                }}
              >
                <div style={{ fontSize: "3rem", marginBottom: "10px" }}>🍃</div>
                <p
                  style={{
                    fontSize: "1.2rem",
                    color: "#8d6e63",
                    fontStyle: "italic",
                  }}
                >
                  {getTrans("no_result")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedTag("ALL");
                  }}
                  style={{
                    marginTop: "15px",
                    background: "none",
                    border: "none",
                    color: "#ff69b4",
                    textDecoration: "underline",
                    cursor: "pointer",
                    fontWeight: "bold",
                    fontFamily: "inherit",
                    fontSize: "1.1rem",
                  }}
                >
                  {getTrans("reset_btn")}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <LanguageSwitcher
        currentLang={currentLang}
        setCurrentLang={handleSetLanguage}
      />
    </>
  );
}
