"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import SakuraFalling from "@/components/SakuraFalling";
import SakuraNav from "@/components/SakuraNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { translations, Lang } from "@/lib/data";
import { formatDateStable } from "@/lib/format";
import { isValidLang, parseSafeImageList } from "@/lib/security";

export type BlogDetailPost = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  contentVi: string;
  contentEn: string;
  contentJp: string;
  images: string;
  createdAt: Date | string;
  tag?: string | null;
};

export default function BlogPostClient({
  post,
  resumeUrl,
}: {
  post: BlogDetailPost | null;
  resumeUrl?: string;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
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

  const displayTitle = post
    ? (currentLang === "vi"
        ? post.titleVi
        : currentLang === "jp"
          ? post.titleJp
          : post.titleEn) ||
      post.titleVi ||
      post.titleEn ||
      "Untitled 🌸"
    : "";

  const displayContent = post
    ? (currentLang === "vi"
        ? post.contentVi
        : currentLang === "jp"
          ? post.contentJp
          : post.contentEn) ||
      post.contentVi ||
      post.contentEn ||
      ""
    : "";

  const images = post ? parseSafeImageList(post.images) : [];

  const bodyFontFamily =
    currentLang === "jp"
      ? "var(--font-noto-serif-jp), serif"
      : currentLang === "vi"
        ? "var(--font-noto-serif), serif"
        : "var(--font-noto-sans), sans-serif";

  const backLabel =
    currentLang === "vi"
      ? "← Quay lại Blog"
      : currentLang === "jp"
        ? "← ブログに戻る"
        : "← Back to Blog";

  return (
    <>
      <main style={{ fontFamily: "var(--font-noto-sans), sans-serif" }}>
        <SakuraFalling />
        <SakuraNav
          t={t}
          currentLang={currentLang}
          setCurrentLang={handleSetLanguage}
          resumeUrl={resumeUrl}
        />

        {post ? (
          <div
            className="container"
            style={{
              paddingTop: "120px",
              paddingBottom: "80px",
              maxWidth: "900px",
              margin: "0 auto",
              paddingLeft: "20px",
              paddingRight: "20px",
            }}
          >
            <Link
              href="/blog"
              style={{
                display: "inline-flex",
                alignItems: "center",
                marginBottom: "30px",
                padding: "10px 25px",
                borderRadius: "30px",
                background: "white",
                color: "#ff69b4",
                textDecoration: "none",
                fontWeight: "bold",
                border: "1px solid #ffc1e3",
                boxShadow: "0 4px 10px rgba(255,105,180,0.1)",
                transition: "0.3s",
              }}
            >
              {backLabel}
            </Link>

            <div
              className="glass-box"
              style={{
                background: "rgba(255, 255, 255, 0.95)",
                borderRadius: "30px",
                padding: "50px 40px",
                boxShadow: "0 10px 30px rgba(255,105,180,0.15)",
                border: "1px solid white",
              }}
            >
              <div
                style={{
                  borderBottom: "2px dashed #ffc1e3",
                  paddingBottom: "30px",
                  marginBottom: "30px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    justifyContent: "center",
                    marginBottom: "15px",
                  }}
                >
                  <span
                    style={{
                      background: "#fff0f5",
                      color: "#ff69b4",
                      padding: "5px 15px",
                      borderRadius: "15px",
                      fontSize: "0.8rem",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                    }}
                  >
                    {post.tag || "Story"}
                  </span>
                  <span
                    style={{
                      background: "#eee",
                      color: "#555",
                      padding: "5px 15px",
                      borderRadius: "15px",
                      fontSize: "0.8rem",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                    }}
                  >
                    {currentLang.toUpperCase()}
                  </span>
                </div>

                <h1
                  style={{
                    fontSize: "2.5rem",
                    color: "#5d4037",
                    lineHeight: "1.3",
                    marginBottom: "15px",
                    fontWeight: "bold",
                    fontFamily: bodyFontFamily,
                  }}
                >
                  {displayTitle}
                </h1>
                <p
                  style={{
                    color: "#8d6e63",
                    fontSize: "0.9rem",
                    fontStyle: "italic",
                  }}
                >
                  {currentLang === "vi"
                    ? "Đăng ngày"
                    : currentLang === "jp"
                      ? "投稿日:"
                      : "Posted on"}{" "}
                  {formatDateStable(post.createdAt, currentLang)}
                </p>
              </div>

              {/* MARKDOWN CONTENT (react-markdown v10 compliant: separate `pre` and inline `code`) */}
              <div
                className="blog-content"
                style={{
                  fontSize: "1.15rem",
                  lineHeight: "1.9",
                  color: "#4a3b32",
                  fontFamily: bodyFontFamily,
                  marginBottom: "50px",
                }}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    a: ({ ...props }) => (
                      <a
                        {...props}
                        style={{
                          color: "#ff69b4",
                          textDecoration: "underline",
                          fontWeight: "bold",
                        }}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    ),
                    p: ({ ...props }) => (
                      <p {...props} style={{ marginBottom: "1.2em" }} />
                    ),
                    h1: ({ ...props }) => (
                      <h1
                        {...props}
                        style={{
                          fontSize: "2rem",
                          color: "#d81b60",
                          marginTop: "1.5em",
                          marginBottom: "0.5em",
                          fontWeight: "bold",
                        }}
                      />
                    ),
                    h2: ({ ...props }) => (
                      <h2
                        {...props}
                        style={{
                          fontSize: "1.75rem",
                          color: "#d81b60",
                          marginTop: "1.5em",
                          marginBottom: "0.5em",
                          fontWeight: "bold",
                        }}
                      />
                    ),
                    h3: ({ ...props }) => (
                      <h3
                        {...props}
                        style={{
                          fontSize: "1.5rem",
                          color: "#d81b60",
                          marginTop: "1.2em",
                          marginBottom: "0.5em",
                          fontWeight: "bold",
                        }}
                      />
                    ),
                    ul: ({ ...props }) => (
                      <ul
                        {...props}
                        style={{
                          listStyleType: "disc",
                          paddingLeft: "2em",
                          marginBottom: "1.2em",
                        }}
                      />
                    ),
                    ol: ({ ...props }) => (
                      <ol
                        {...props}
                        style={{
                          listStyleType: "decimal",
                          paddingLeft: "2em",
                          marginBottom: "1.2em",
                        }}
                      />
                    ),
                    li: ({ ...props }) => (
                      <li {...props} style={{ marginBottom: "0.5em" }} />
                    ),
                    strong: ({ ...props }) => (
                      <strong
                        {...props}
                        style={{ color: "#d81b60", fontWeight: "bold" }}
                      />
                    ),
                    blockquote: ({ ...props }) => (
                      <blockquote
                        {...props}
                        style={{
                          borderLeft: "4px solid #ff69b4",
                          paddingLeft: "1rem",
                          fontStyle: "italic",
                          color: "#8d6e63",
                          background: "#fff0f5",
                          padding: "10px 16px",
                          borderRadius: "0 10px 10px 0",
                          marginBottom: "1.2em",
                        }}
                      />
                    ),
                    pre: ({ children, ...props }) => (
                      <pre
                        {...props}
                        style={{
                          background: "#fafafa",
                          padding: "15px",
                          borderRadius: "15px",
                          overflowX: "auto",
                          marginBottom: "1.2em",
                          border: "1px solid #ffc1e3",
                        }}
                      >
                        {children}
                      </pre>
                    ),
                    code: ({ className, children, ...props }) => {
                      const isBlock = Boolean(className?.startsWith("language-"));
                      return (
                        <code
                          {...props}
                          className={className}
                          style={
                            isBlock
                              ? {
                                  color: "#5d4037",
                                  fontFamily: "monospace",
                                  fontSize: "0.9em",
                                }
                              : {
                                  background: "#fff0f5",
                                  color: "#d81b60",
                                  padding: "2px 6px",
                                  borderRadius: "6px",
                                  fontSize: "0.9em",
                                  fontFamily: "monospace",
                                }
                          }
                        >
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {displayContent}
                </ReactMarkdown>
              </div>

              {/* GALLERY */}
              {images.length > 0 && (
                <div
                  style={{
                    marginTop: "40px",
                    borderTop: "2px dashed #ffc1e3",
                    paddingTop: "40px",
                  }}
                >
                  <h3
                    style={{
                      color: "#ff69b4",
                      marginBottom: "20px",
                      textAlign: "center",
                      fontSize: "1.5rem",
                    }}
                  >
                    📸 Gallery
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "30px",
                    }}
                  >
                    {images.map((imgUrl, index) => (
                      <div
                        key={index}
                        style={{
                          width: "100%",
                          borderRadius: "20px",
                          overflow: "hidden",
                          boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
                          border: "5px solid white",
                        }}
                      >
                        <img
                          src={imgUrl}
                          alt={`${displayTitle} - ${index + 1}`}
                          loading="lazy"
                          style={{
                            width: "100%",
                            height: "auto",
                            display: "block",
                          }}
                        />
                        {images.length > 1 && (
                          <div
                            style={{
                              padding: "10px",
                              textAlign: "center",
                              background: "#fff0f5",
                              color: "#8d6e63",
                              fontSize: "0.9rem",
                              fontStyle: "italic",
                            }}
                          >
                            Image {index + 1} / {images.length}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center", paddingTop: "150px" }}>
            <h1 style={{ color: "#8d6e63", fontSize: "2rem", marginBottom: "16px" }}>
              {currentLang === "vi"
                ? "Không tìm thấy bài viết 🍃"
                : currentLang === "jp"
                  ? "記事が見つかりませんでした 🍃"
                  : "Post not found 🍃"}
            </h1>
            <Link
              href="/blog"
              style={{
                color: "#ff69b4",
                fontWeight: "bold",
                textDecoration: "underline",
              }}
            >
              {backLabel}
            </Link>
          </div>
        )}
      </main>

      <LanguageSwitcher
        currentLang={currentLang}
        setCurrentLang={handleSetLanguage}
      />
    </>
  );
}
