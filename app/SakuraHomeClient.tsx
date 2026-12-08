"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

import SakuraCursorTrail from "@/components/SakuraCursorTrail";
import SakuraFalling from "@/components/SakuraFalling";
import JapaneseScroll from "@/components/JapaneseScroll";
import SakuraNav from "@/components/SakuraNav";
import { translations, Lang } from "@/lib/data";
import { trackVisit } from "@/lib/actions";
import SakuraAiChatBox from "@/components/SakuraAiChatBox";
import LanguageSwitcher from "@/components/LanguageSwitcher";

import ScrollReveal from "@/components/ScrollReveal";
import TypewriterText from "@/components/TypewriterText";

const MY_NAMES = { vi: "Vũ Trí Dũng", en: "David Miller", jp: "明菜青い" };
const LOADING_POEMS = {
  en: [
    "Crafting digital dreams...",
    "The cherry blossoms fall, code stands tall...",
    "Code is poetry written by logic...",
  ],
  vi: [
    "Dệt mộng kỹ thuật số...",
    "Cánh hoa tàn, nhưng hồn hoa vẫn nở...",
    "Lập trình là nghệ thuật sắp đặt tư duy...",
  ],
  jp: [
    "デジタルな夢を紡ぐ...",
    "桜散る、コードに残る、夢の跡...",
    "継続は力なり...",
  ],
};

const HandwritingText = ({
  text,
  color,
  fontClass,
}: {
  text: string;
  color: string;
  fontClass: string;
}) => {
  return (
    <div style={{ width: "100%", maxWidth: "900px", margin: "0 auto" }}>
      <svg
        viewBox="0 0 1000 150"
        style={{ width: "100%", height: "auto", overflow: "visible" }}
      >
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="middle"
          className={`svg-text-draw ${fontClass}`}
          style={{ stroke: color, fontSize: "40px", letterSpacing: "2px" }}
        >
          {text}
        </text>
      </svg>
    </div>
  );
};

type Post = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  images: string;
  createdAt: Date | string;
  tag?: string;
};
type SectionData = { contentEn: string; contentVi: string; contentJp: string };
type SectionBox = {
  id: string;
  title: string;
  items: { label: string; value: string }[];
};
type HeroData = {
  fullName: string;
  nickName1: string;
  nickName2: string;
  avatarUrl: string;
  greeting: string;
  description: string;
  typewriter: string;
};
interface ExpItem {
  id: string;
  time: string;
  role: string;
  details: string[];
}
interface ExpGroup {
  id: string;
  title: string;
  items: ExpItem[];
}

const EmptyState = ({ message, lang }: { message?: string; lang?: Lang }) => (
  <div
    className="glass-box"
    style={{
      textAlign: "center",
      padding: "40px",
      color: "#8d6e63",
      fontStyle: "italic",
      background: "rgba(255,255,255,0.6)",
    }}
  >
    <div style={{ fontSize: "2rem", marginBottom: "10px" }}>🍃</div>
    <p>
      {message ||
        (lang === "vi"
          ? "Đang cập nhật dữ liệu..."
          : lang === "jp"
            ? "データ更新中..."
            : "Updating data...")}
    </p>
  </div>
);

export default function SakuraHomeClient({ initialData }: { initialData: any }) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [isLoading, setIsLoading] = useState(true);

  // FIX 1: Cung cấp giá trị mặc định cho bài thơ ngay từ đầu để không bị lỗi SVG text rỗng
  const [loadingQuotes, setLoadingQuotes] = useState({
    en: LOADING_POEMS.en[0],
    vi: LOADING_POEMS.vi[0],
    jp: LOADING_POEMS.jp[0],
  });

  const [dbUniProjects, setDbUniProjects] = useState<Post[]>(initialData?.dbUniProjects || []);
  const [dbPersonalProjects, setDbPersonalProjects] = useState<Post[]>(initialData?.dbPersonalProjects || []);
  const [dbItEvents, setDbItEvents] = useState<Post[]>(initialData?.dbItEvents || []);
  const [dbOtherEvents, setDbOtherEvents] = useState<Post[]>(initialData?.dbOtherEvents || []);
  const [dbLangCerts, setDbLangCerts] = useState<Post[]>(initialData?.dbLangCerts || []);
  const [dbTechCerts, setDbTechCerts] = useState<Post[]>(initialData?.dbTechCerts || []);
  const [dbOtherCerts, setDbOtherCerts] = useState<Post[]>(initialData?.dbOtherCerts || []);
  const [latestPosts, setLatestPosts] = useState<Post[]>(initialData?.latestPosts || []);
  const [dbAchievements, setDbAchievements] = useState<Post[]>(initialData?.dbAchievements || []);
  const [dynamicSections, setDynamicSections] = useState<
    Record<string, SectionData>
  >(initialData?.dynamicSections || {});
  
  let initialGlobalConfig = null;
  if (initialData?.dynamicSections?.global_config) {
    try {
      initialGlobalConfig = JSON.parse(initialData.dynamicSections.global_config.contentEn);
    } catch {}
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [globalConfig, setGlobalConfig] = useState<any>(initialGlobalConfig);

  const [projSort, setProjSort] = useState<"newest" | "oldest">("newest");
  const t = translations[currentLang];

  useEffect(() => {
    const savedLang = localStorage.getItem("sakura_lang") as Lang;
    if (savedLang && ["en", "vi", "jp"].includes(savedLang)) {
      setCurrentLang(savedLang);
    }
    
    // Tracking (user-agent read server-side from headers)
    const validSavedLang: Lang =
      savedLang && ["en", "vi", "jp"].includes(savedLang) ? savedLang : "en";
    trackVisit(validSavedLang);

    setLoadingQuotes({
      en: LOADING_POEMS.en[Math.floor(Math.random() * LOADING_POEMS.en.length)],
      vi: LOADING_POEMS.vi[Math.floor(Math.random() * LOADING_POEMS.vi.length)],
      jp: LOADING_POEMS.jp[Math.floor(Math.random() * LOADING_POEMS.jp.length)],
    });

    const hasVisited = sessionStorage.getItem("sakura_intro_played");
    if (hasVisited) {
      setIsLoading(false);
    } else {
      setTimeout(() => {
        setIsLoading(false);
        sessionStorage.setItem("sakura_intro_played", "true");
      }, 2000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSetLanguage = (lang: Lang) => {
    setCurrentLang(lang);
    localStorage.setItem("sakura_lang", lang);
  };

  const getTxt = (key: string) => {
    const d = dynamicSections[key];
    if (!d) return null;
    return (
      (currentLang === "en"
        ? d.contentEn
        : currentLang === "vi"
          ? d.contentVi
          : d.contentJp) || null
    );
  };

  const getJson = <T,>(key: string): T | null => {
    const d = dynamicSections[key];
    if (!d) return null;
    try {
      return JSON.parse(
        currentLang === "en"
          ? d.contentEn
          : currentLang === "vi"
            ? d.contentVi
            : d.contentJp,
      );
    } catch {
      return null;
    }
  };

  const hero = (() => {
    const d = getJson<HeroData>("hero");
    return (
      d || {
        fullName: "Vu Tri Dung",
        nickName1: "David Miller",
        nickName2: "Akina Aoi",
        avatarUrl: "/pictures/VuTriDung.jpg",
        greeting: "Hi, I am",
        description: "Loading...",
        typewriter: "[]",
      }
    );
  })();

  let typewriterWords = ["Developer", "Student"];
  try {
    if (hero.typewriter) typewriterWords = JSON.parse(hero.typewriter);
  } catch {}

  const currentMainName = MY_NAMES[currentLang];
  const subNames = [
    { lang: "vi", label: "VN", val: MY_NAMES.vi },
    { lang: "en", label: "GB", val: MY_NAMES.en },
    { lang: "jp", label: "JP", val: MY_NAMES.jp },
  ].filter((n) => n.val !== currentMainName);

  const getCover = (json: string) => {
    try {
      const arr = JSON.parse(json);
      return arr.length > 0 && arr[0]
        ? arr[0]
        : "https://placehold.co/600x400/ffc0cb/ffffff?text=Sakura";
    } catch {
      return "https://placehold.co/600x400/ffc0cb/ffffff?text=Sakura";
    }
  };

  // FIX 3: Luôn có tên thay thế nếu tên ngôn ngữ hiện tại đang bị trống
  const getTitle = (p: Post) => {
    const t =
      currentLang === "vi"
        ? p.titleVi
        : currentLang === "jp"
          ? p.titleJp
          : p.titleEn;
    return t || p.titleVi || "Untitled 🌸";
  };

  const profileBoxes = getJson<SectionBox[]>("profile");
  const contactBoxes = getJson<SectionBox[]>("contact");
  const experienceData = getJson<ExpGroup[]>("experience");
  const skillsBoxes = getJson<SectionBox[]>("skills");

  const getFontFamily = (lang: string) => {
    if (lang === "vi") return "var(--font-noto-serif)";
    if (lang === "jp") return "var(--font-noto-serif-jp)";
    return "var(--font-noto-sans)";
  };

  const filterProjects = (projects: Post[]) => {
    const res = [...projects];
    res.sort((a, b) => {
      const tA = new Date(a.createdAt).getTime();
      const tB = new Date(b.createdAt).getTime();
      return projSort === "newest" ? tB - tA : tA - tB;
    });
    return res;
  };

  const scrollCarousel = (id: string, direction: number) => {
    const container = document.getElementById(id);
    if (container)
      container.scrollBy({ left: direction * 300, behavior: "smooth" });
  };

  return (
    <>
      <main style={{ fontFamily: getFontFamily(currentLang) }}>
        <SakuraFalling />
        <SakuraCursorTrail />
        <SakuraNav
          t={t}
          currentLang={currentLang}
          setCurrentLang={handleSetLanguage}
          resumeUrl={globalConfig?.resumeUrl}
        />

        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
            padding: "20px",
            opacity: isLoading ? 1 : 0,
            visibility: isLoading ? "visible" : "hidden",
            transition: "opacity 1s ease, visibility 1s ease",
            pointerEvents: isLoading ? "auto" : "none",
          }}
        >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                zIndex: -1,
                background: "rgba(255, 240, 245, 0.75)",
              }}
            >
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="none"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: 0.5,
                }}
              >
                <source src="/videos/sakura_bg.mp4" type="video/mp4" />
              </video>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  background: "rgba(255, 255, 255, 0.2)",
                  backdropFilter: "blur(4px)",
                }}
              ></div>
            </div>
            <div
              style={{
                fontSize: "4rem",
                animation: "spin-slow 3s linear infinite",
                marginBottom: "10px",
              }}
            >
              🌸
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                width: "100%",
                maxWidth: "900px",
                zIndex: 10,
              }}
            >
              <HandwritingText
                text={`"${loadingQuotes[currentLang] || loadingQuotes.en}"`}
                color="#5d4037"
                fontClass="font-dancing"
              />
            </div>
          </div>
        
          <div style={{
               opacity: isLoading ? 0 : 1, 
               transition: "opacity 1.5s ease 0.5s", 
               pointerEvents: isLoading ? "none" : "auto",
               height: isLoading ? "100vh" : "auto",
               overflow: isLoading ? "hidden" : "visible",
          }}>
            <section id="home" className="hero-section">
              <div className="hero-text">
                <span className="hero-greeting">{hero.greeting}</span>
                <h1
                  className="hero-name"
                  style={{ fontFamily: getFontFamily(currentLang) }}
                >
                  {currentMainName}
                </h1>
                <h2
                  style={{
                    fontSize: "1.5rem",
                    color: "#8d6e63",
                    marginBottom: "15px",
                  }}
                >
                  {t.hero_iam} <TypewriterText words={typewriterWords} />
                </h2>
                <div className="hero-names-box">
                  {subNames.map((sub, idx) => (
                    <span key={idx} className="hero-badge">
                      <strong style={{ color: "#ff69b4", marginRight: "5px" }}>
                        {sub.label}
                      </strong>
                      {sub.val}
                    </span>
                  ))}
                </div>
                {globalConfig?.isOpenForWork && (
                  <div
                    style={{
                      color: "#2e7d32",
                      fontWeight: "bold",
                      marginBottom: "20px",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        background: "#2e7d32",
                        borderRadius: "50%",
                      }}
                    ></span>
                    {currentLang === "vi"
                      ? "Đang tìm việc"
                      : currentLang === "jp"
                        ? "求職中"
                        : "Open for Work"}
                  </div>
                )}
                <p className="hero-desc">{hero.description}</p>
                <div className="hero-btns">
                  <a href="#projects" className="btn-big btn-pink">
                    {t.btn_view_project}
                  </a>
                  <a href="#contact" className="btn-big btn-white">
                    {t.btn_contact}
                  </a>
                  <Link
                    href="/faq"
                    className="btn-big"
                    style={{
                      background: "white",
                      border: "2px dashed #ff69b4",
                      color: "#ff69b4",
                    }}
                  >
                    ❓ FAQ
                  </Link>
                </div>
              </div>

              <div className="hero-image-container">
                <div className="blob-bg"></div>
                <Image
                  src={hero.avatarUrl || "/pictures/VuTriDung.jpg"}
                  alt="Real Face"
                  className="avatar-real"
                  width={450}
                  height={450}
                  sizes="(max-width: 900px) 200px, 450px"
                  quality={75}
                  priority
                  fetchPriority="high"
                />
                <Image
                  src="/pictures/sakura_avatar.png"
                  alt="Frame"
                  className="avatar-frame-overlay"
                  width={450}
                  height={450}
                  sizes="(max-width: 900px) 200px, 450px"
                  quality={75}
                  priority
                  fetchPriority="high"
                />
              </div>
            </section>

            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "0 20px",
              }}
            >
              <section
                id="about"
                style={{
                  padding: "80px 0",
                  textAlign: "center",
                  scrollMarginTop: "100px",
                }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_about} ✿</span>
                  </h2>
                  {getTxt("about") ? (
                    <div className="glass-box">
                      <p style={{ whiteSpace: "pre-line", lineHeight: "1.8", textAlign: "justify" }}>
                        {getTxt("about")}
                      </p>
                    </div>
                  ) : (
                    <EmptyState lang={currentLang} />
                  )}
                </JapaneseScroll>
</ScrollReveal>
              </section>

              <section
                id="profile"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_profile} ✿</span>
                  </h2>
                  {profileBoxes && profileBoxes.length > 0 ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(350px, 1fr))",
                        gap: "30px",
                      }}
                    >
                      {profileBoxes.map((box, boxIndex) => (
                        <ScrollReveal key={box.id} delay={boxIndex * 0.1}>
                          <div
                            className="glass-box"
                            style={{
                              padding: "30px",
                              background: "rgba(255,255,255,0.9)",
                              height: "100%",
                            }}
                          >
                            <h3
                              style={{
                                color: "#ff69b4",
                                borderBottom: "1px dashed #ffc1e3",
                                paddingBottom: "10px",
                                marginBottom: "15px",
                              }}
                            >
                              {box.title}
                            </h3>
                            {box.items.map((it, i) => (
                              <div
                                key={i}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  marginBottom: "10px",
                                }}
                              >
                                <span
                                  style={{
                                    fontWeight: "bold",
                                    color: "#aaa",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  {it.label}
                                </span>
                                <span
                                  style={{
                                    fontWeight: "bold",
                                    color: "#5d4037",
                                    textAlign: "right",
                                  }}
                                >
                                  {it.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        </ScrollReveal>
                      ))}
                    </div>
                  ) : (
                    <EmptyState lang={currentLang} />
                  )}
                </JapaneseScroll>
</ScrollReveal>
              </section>

              <section
                id="certificates"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_cert} ✿</span>
                  </h2>
                  <h3
                    style={{
                      fontSize: "1.5rem",
                      marginBottom: "20px",
                      color: "#4a3b32",
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    ❖ {t.cat_lang}
                  </h3>
                                    <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("lang-certs", -1)}>&#10094;</button><div className="carousel-container" id="lang-certs">
{dbLangCerts.length > 0 ? (
                      dbLangCerts.map((p, i) => (
                        <ScrollReveal key={p.id} delay={i * 0.1}>
                          <Link
                            href={`/blog/${p.id}`}
                            className="glass-box"
                            style={{
                              padding: 0,
                              overflow: "hidden",
                              display: "block",
                              transition: "0.3s",
                            }}
                          >
                            <div
                              className="img-wrapper"
                              style={{ height: 180, position: "relative" }}
                            >
                              <img
                                src={getCover(p.images)}
                                alt={getTitle(p)}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                            <div style={{ padding: "20px" }}>
                              <h3
                                style={{ fontWeight: "bold", color: "#5d4037" }}
                              >
                                {getTitle(p)}
                              </h3>
                            </div>
                          </Link>
                        </ScrollReveal>
                      ))
                    ) : (
                      <EmptyState
                        lang={currentLang}
                        message="Chưa có chứng chỉ 🍃"
                      />
                    )}
                  </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("lang-certs", 1)}>&#10095;</button></div>

                  <h3
                    style={{
                      fontSize: "1.5rem",
                      marginBottom: "20px",
                      color: "#4a3b32",
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    ❖ {t.cat_tech}
                  </h3>
                                    <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("tech-certs", -1)}>&#10094;</button><div className="carousel-container" id="tech-certs">
{dbTechCerts.length > 0 ? (
                      dbTechCerts.map((p, i) => (
                        <ScrollReveal key={p.id} delay={i * 0.1}>
                          <Link
                            href={`/blog/${p.id}`}
                            className="glass-box"
                            style={{
                              padding: 0,
                              overflow: "hidden",
                              display: "block",
                              transition: "0.3s",
                            }}
                          >
                            <div
                              className="img-wrapper"
                              style={{ height: 180, position: "relative" }}
                            >
                              <img
                                src={getCover(p.images)}
                                alt={getTitle(p)}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                            <div style={{ padding: "20px" }}>
                              <h3
                                style={{ fontWeight: "bold", color: "#5d4037" }}
                              >
                                {getTitle(p)}
                              </h3>
                            </div>
                          </Link>
                        </ScrollReveal>
                      ))
                    ) : (
                      <EmptyState
                        lang={currentLang}
                        message="Chưa có chứng chỉ 🍃"
                      />
                    )}
                  </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("tech-certs", 1)}>&#10095;</button></div>

                  <h3
                    style={{
                      fontSize: "1.5rem",
                      marginTop: "40px",
                      marginBottom: "20px",
                      color: "#4a3b32",
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    ❖{" "}
                    {currentLang === "vi"
                      ? "Các chứng chỉ khác"
                      : currentLang === "jp"
                        ? "その他の証明書"
                        : "Other Certificates"}
                  </h3>
                                    <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("other-certs", -1)}>&#10094;</button><div className="carousel-container" id="other-certs">
{dbOtherCerts.length > 0 ? (
                      dbOtherCerts.map((p, i) => (
                        <ScrollReveal key={p.id} delay={i * 0.1}>
                          <Link
                            href={`/blog/${p.id}`}
                            className="glass-box"
                            style={{
                              padding: 0,
                              overflow: "hidden",
                              display: "block",
                              transition: "0.3s",
                            }}
                          >
                            <div
                              className="img-wrapper"
                              style={{ height: 180, position: "relative" }}
                            >
                              <img
                                src={getCover(p.images)}
                                alt={getTitle(p)}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                            <div style={{ padding: "20px" }}>
                              <h3
                                style={{ fontWeight: "bold", color: "#5d4037" }}
                              >
                                {getTitle(p)}
                              </h3>
                            </div>
                          </Link>
                        </ScrollReveal>
                      ))
                    ) : (
                      <EmptyState
                        lang={currentLang}
                        message="Chưa có chứng chỉ 🍃"
                      />
                    )}
                  </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("other-certs", 1)}>&#10095;</button></div>
                </JapaneseScroll>
</ScrollReveal>
              </section>

              <section
                id="career"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_career} ✿</span>
                  </h2>
                  {getTxt("career") ? (
                    <div
                      className="glass-box"
                      style={{ borderLeft: "10px solid #ff69b4" }}
                    >
                      <p
                        style={{
                          whiteSpace: "pre-line",
                          fontStyle: "italic",
                          fontSize: "1.2rem",
                          lineHeight: "1.8",
                          color: "#5d4037",
                        }}
                      >
                        &quot;{getTxt("career")}&quot;
                      </p>
                    </div>
                  ) : (
                    <EmptyState lang={currentLang} />
                  )}
                </JapaneseScroll>
</ScrollReveal>
              </section>

              <section
                id="achievements"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_achievements} ✿</span>
                  </h2>
                  <p
                    style={{
                      textAlign: "center",
                      marginBottom: 30,
                      color: "#4a3b32",
                      fontWeight: "bold",
                    }}
                  >
                    {t.achievements_desc}
                  </p>
                  {dbAchievements.length > 0 ? (
                    <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("achievements", -1)}>&#10094;</button><div className="carousel-container" id="achievements">
                      {dbAchievements.map((p, i) => (
                        <ScrollReveal key={p.id} delay={i * 0.1}>
                          <Link
                            href={`/blog/${p.id}`}
                            className="glass-box"
                            style={{
                              padding: 0,
                              overflow: "hidden",
                              display: "block",
                            }}
                          >
                            <div
                              className="img-wrapper"
                              style={{ height: 200, position: "relative" }}
                            >
                              <img
                                src={getCover(p.images)}
                                alt={getTitle(p)}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                            <div style={{ padding: "20px" }}>
                              <h3
                                style={{ fontWeight: "bold", color: "#5d4037" }}
                              >
                                {getTitle(p)}
                              </h3>
                            </div>
                          </Link>
                        </ScrollReveal>
                      ))}
                    </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("achievements", 1)}>&#10095;</button></div>
                  ) : (
                    <EmptyState lang={currentLang} />
                  )}
                </JapaneseScroll>
</ScrollReveal>
              </section>

              <section
                id="skills"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
                  <JapaneseScroll>
                    <h2 className="section-title">
                      <span>✿ {t.sec_skills} ✿</span>
                    </h2>
                    {skillsBoxes && skillsBoxes.length > 0 ? (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(350px, 1fr))",
                          gap: "30px",
                        }}
                      >
                        {skillsBoxes.map((box, boxIndex) => (
                          <ScrollReveal key={box.id} delay={boxIndex * 0.1}>
                            <div
                              className="glass-box"
                              style={{
                                padding: "30px",
                                background: "rgba(255,255,255,0.9)",
                                height: "100%",
                              }}
                            >
                              <h3
                                style={{
                                  color: "#8e0000",
                                  borderBottom: "1px dashed #d4af37",
                                  paddingBottom: "10px",
                                  marginBottom: "15px",
                                  fontWeight: "bold",
                                }}
                              >
                                {box.title}
                              </h3>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "12px",
                                }}
                              >
                                {box.items.map((it, i) => (
                                  <div
                                    key={i}
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      borderBottom: "1px solid #fff0f5",
                                      paddingBottom: "8px",
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontWeight: "bold",
                                        color: "#8d6e63",
                                        fontSize: "0.85rem",
                                        width: "35%",
                                      }}
                                    >
                                      {it.label}
                                    </span>
                                    <span
                                      style={{
                                        fontWeight: "bold",
                                        color: "#5d4037",
                                        textAlign: "right",
                                        width: "65%",
                                      }}
                                    >
                                      {it.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </ScrollReveal>
                        ))}
                      </div>
                    ) : (
                      <EmptyState lang={currentLang} />
                    )}
                  </JapaneseScroll>
                </ScrollReveal>
              </section>

              <section
                id="experience"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_exp} ✿</span>
                  </h2>
                  {experienceData && experienceData.length > 0 ? (
                    <div
                      style={{
                        borderLeft: "2px solid #ffb7b2",
                        paddingLeft: "30px",
                      }}
                    >
                      {experienceData.map((group) => (
                        <div key={group.id} style={{ marginBottom: 50 }}>
                          <h3
                            style={{
                              color: "#ff69b4",
                              marginBottom: 20,
                              fontSize: "1.5rem",
                              background: "rgba(255,255,255,0.8)",
                              display: "inline-block",
                              padding: "5px 15px",
                              borderRadius: "10px",
                            }}
                          >
                            {group.title}
                          </h3>
                          {group.items.map((item, i) => (
                            <ScrollReveal key={item.id} delay={i * 0.1}>
                              <div
                                style={{
                                  marginBottom: "40px",
                                  position: "relative",
                                }}
                              >
                                <div
                                  style={{
                                    position: "absolute",
                                    left: "-36px",
                                    top: "0",
                                    width: "14px",
                                    height: "14px",
                                    background: "#ff69b4",
                                    borderRadius: "50%",
                                    border: "3px solid white",
                                    boxShadow: "0 0 0 2px #ffb7b2",
                                  }}
                                ></div>
                                <div
                                  className="glass-box"
                                  style={{
                                    padding: "25px",
                                    background: "rgba(255,255,255,0.95)",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      marginBottom: "10px",
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: "1.2rem",
                                        fontWeight: "bold",
                                        color: "#5d4037",
                                      }}
                                    >
                                      {item.role}
                                    </span>
                                    <span
                                      style={{
                                        background: "#fff0f5",
                                        color: "#ff69b4",
                                        padding: "5px 15px",
                                        borderRadius: "15px",
                                        fontWeight: "bold",
                                        fontSize: "0.9rem",
                                      }}
                                    >
                                      {item.time}
                                    </span>
                                  </div>
                                  <ul style={{ paddingLeft: 20 }}>
                                    {item.details.map((l, idx) => (
                                      <li
                                        key={idx}
                                        style={{
                                          listStyle: "disc",
                                          fontSize: "0.95rem",
                                          marginBottom: "5px",
                                          color: "#666",
                                        }}
                                      >
                                        {l}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </ScrollReveal>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState lang={currentLang} />
                  )}
                </JapaneseScroll>
              </ScrollReveal>
            </section>

            <section
              id="projects"
              style={{ padding: "80px 0", scrollMarginTop: "100px" }}
            >
              <ScrollReveal>
                <JapaneseScroll>
                  <h2 className="section-title">
                    <span>✿ {t.sec_proj} ✿</span>
                  </h2>
                    <div
                      style={{
                        marginBottom: "35px",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <button
                        onClick={() =>
                          setProjSort((prev) =>
                            prev === "newest" ? "oldest" : "newest",
                          )
                        }
                        style={{
                          whiteSpace: "nowrap",
                          padding: "10px 24px",
                          borderRadius: "20px",
                          background: "linear-gradient(135deg, #8e0000, #b71c1c)",
                          border: "1px solid #d4af37",
                          color: "#fff3b0",
                          fontWeight: "bold",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.9rem",
                          boxShadow: "0 4px 15px rgba(142, 0, 0, 0.25)",
                          transition: "0.3s",
                        }}
                      >
                        {projSort === "newest"
                          ? "⌚ Newest First"
                          : "⌛ Oldest First"}
                      </button>
                    </div>

                    {[
                      {
                        title: t.cat_uni_proj,
                        data: dbUniProjects,
                        id: "uni-projects",
                      },
                      {
                        title: t.cat_personal_proj,
                        data: dbPersonalProjects,
                        id: "personal-projects",
                      },
                    ].map((cat, idx) => {
                      const filteredData = filterProjects(cat.data);
                      return (
                        <div key={idx} style={{ marginBottom: "50px" }}>
                          <h3
                            style={{
                              fontSize: "1.5rem",
                              color: "#4a3b32",
                              marginBottom: "20px",
                              textAlign: "center",
                              fontWeight: "bold",
                            }}
                          >
                            ❖ {cat.title}{" "}
                            <span
                              style={{
                                fontSize: "0.9rem",
                                color: "#8d6e63",
                                fontWeight: "normal",
                              }}
                            >
                              ({filteredData.length})
                            </span>
                          </h3>
                          {filteredData.length > 0 ? (
                            <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel(cat.id, -1)}>&#10094;</button><div className="carousel-container" id={cat.id}>
                              {filteredData.map((p, i) => (
                                <ScrollReveal key={p.id} delay={i * 0.1}>
                                  <Link
                                    href={`/blog/${p.id}`}
                                    className="glass-box"
                                    style={{
                                      padding: 0,
                                      overflow: "hidden",
                                      transition: "0.3s",
                                      height: "100%",
                                      display: "flex",
                                      flexDirection: "column",
                                    }}
                                  >
                                    <div
                                      className="img-wrapper"
                                      style={{
                                        height: "200px",
                                        overflow: "hidden",
                                        position: "relative",
                                      }}
                                    >
                                      <img
                                        src={getCover(p.images)}
                                        alt={getTitle(p)}
                                        loading="lazy"
                                        style={{
                                          width: "100%",
                                          height: "100%",
                                          objectFit: "cover",
                                        }}
                                      />
                                    </div>
                                    <div
                                      style={{
                                        padding: "20px",
                                        flex: 1,
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "space-between",
                                      }}
                                    >
                                      <h3
                                        style={{
                                          fontWeight: "bold",
                                          color: "#5d4037",
                                          marginBottom: "15px",
                                        }}
                                      >
                                        {getTitle(p)}
                                      </h3>
                                      <div
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                        }}
                                      >
                                        <span
                                          style={{
                                            fontSize: "0.75rem",
                                            color: "#aaa",
                                          }}
                                        >
                                          {new Date(
                                            p.createdAt,
                                          ).toLocaleDateString()}
                                        </span>
                                        <span
                                          style={{
                                            fontSize: "0.8rem",
                                            color: "#8e0000",
                                            fontWeight: "bold",
                                            textTransform: "uppercase",
                                          }}
                                        >
                                          Details →
                                        </span>
                                      </div>
                                    </div>
                                  </Link>
                                </ScrollReveal>
                              ))}
                            </div><button className="nav-btn next-btn" onClick={() => scrollCarousel(cat.id, 1)}>&#10095;</button></div>
                          ) : (
                            <EmptyState lang={currentLang} />
                          )}
                        </div>
                      );
                    })}
                  </JapaneseScroll>
                </ScrollReveal>
              </section>

              <section
                id="blog"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
                  <JapaneseScroll>
                    <h2 className="section-title">
                      <span>
                        ✿ 09.{" "}
                        {currentLang === "vi"
                          ? "BLOG & CÂU CHUYỆN"
                          : currentLang === "jp"
                            ? "ブログ・物語"
                            : "BLOG & STORIES"}{" "}
                        ✿
                      </span>
                    </h2>
                    <div
                      style={{
                        textAlign: "center",
                        marginBottom: "35px",
                      }}
                    >
                      <Link
                        href="/blog"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          background: "linear-gradient(135deg, #8e0000, #b71c1c)",
                          border: "1px solid #d4af37",
                          padding: "10px 24px",
                          borderRadius: "20px",
                          color: "#fff3b0",
                          fontWeight: "bold",
                          fontSize: "0.9rem",
                          boxShadow: "0 4px 15px rgba(142, 0, 0, 0.25)",
                          transition: "0.3s",
                        }}
                      >
                        {currentLang === "vi"
                          ? "Xem tất cả bài viết →"
                          : currentLang === "jp"
                            ? "すべての記事を見る →"
                            : "View All Posts →"}
                      </Link>
                    </div>
                    {latestPosts.length > 0 ? (
                      <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("blog-posts", -1)}>&#10094;</button><div className="carousel-container" id="blog-posts">
                        {latestPosts.map((p, i) => (
                          <ScrollReveal key={p.id} delay={i * 0.1}>
                            <Link
                              href={`/blog/${p.id}`}
                              className="glass-box"
                              style={{
                                padding: 0,
                                overflow: "hidden",
                                display: "block",
                              }}
                            >
                              <div
                                className="img-wrapper"
                                style={{ height: 180, position: "relative" }}
                              >
                                <img
                                  src={getCover(p.images)}
                                  alt={getTitle(p)}
                                  loading="lazy"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div style={{ padding: "20px" }}>
                                <h3
                                  style={{
                                    fontWeight: "bold",
                                    color: "#5d4037",
                                    marginBottom: "5px",
                                  }}
                                >
                                  {getTitle(p)}
                                </h3>
                                <span
                                  style={{ fontSize: "0.8rem", color: "#aaa" }}
                                >
                                  {new Date(p.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </Link>
                          </ScrollReveal>
                        ))}
                      </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("blog-posts", 1)}>&#10095;</button></div>
                    ) : (
                      <EmptyState lang={currentLang} />
                    )}
                  </JapaneseScroll>
                </ScrollReveal>
              </section>

              <section
                id="gallery"
                style={{ padding: "80px 0", scrollMarginTop: "100px" }}
              >
                <ScrollReveal>
                  <JapaneseScroll>
                    <h2 className="section-title">
                      <span>
                        ✿ 10.{" "}
                        {currentLang === "vi"
                          ? "THƯ VIỆN ẢNH"
                          : currentLang === "jp"
                            ? "ギャラリー"
                            : "GALLERY"}{" "}
                        ✿
                      </span>
                    </h2>
                    <h3
                      style={{
                        fontSize: "1.5rem",
                        marginBottom: 20,
                        color: "#4a3b32",
                        textAlign: "center",
                        fontWeight: "bold",
                      }}
                    >
                      ❖ {t.cat_it_event || "IT Events"}
                    </h3>
                    {dbItEvents.length > 0 ? (
                      <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("it-events", -1)}>&#10094;</button><div className="carousel-container" id="it-events">
                        {dbItEvents.map((p, i) => (
                          <ScrollReveal key={p.id} delay={i * 0.1}>
                            <Link
                              href={`/blog/${p.id}`}
                              className="glass-box"
                              style={{
                                padding: 0,
                                overflow: "hidden",
                                display: "block",
                              }}
                            >
                              <div
                                className="img-wrapper"
                                style={{ height: 200, position: "relative" }}
                              >
                                <img
                                  src={getCover(p.images)}
                                  alt={getTitle(p)}
                                  loading="lazy"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div style={{ padding: "20px" }}>
                                <h3
                                  style={{ fontWeight: "bold", color: "#5d4037" }}
                                >
                                  {getTitle(p)}
                                </h3>
                              </div>
                            </Link>
                          </ScrollReveal>
                        ))}
                      </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("it-events", 1)}>&#10095;</button></div>
                    ) : (
                      <EmptyState lang={currentLang} />
                    )}

                    <h3
                      style={{
                        fontSize: "1.5rem",
                        marginTop: 40,
                        marginBottom: 20,
                        color: "#4a3b32",
                        textAlign: "center",
                        fontWeight: "bold",
                      }}
                    >
                      ❖{" "}
                      {currentLang === "vi"
                        ? "Sự Kiện Khác"
                        : currentLang === "jp"
                          ? "その他のイベント"
                          : "Other Events"}
                    </h3>
                    {dbOtherEvents.length > 0 ? (
                      <div className="carousel-wrapper" style={{ marginBottom: "30px" }}><button className="nav-btn prev-btn" onClick={() => scrollCarousel("other-events", -1)}>&#10094;</button><div className="carousel-container" id="other-events">
                        {dbOtherEvents.map((p, i) => (
                          <ScrollReveal key={p.id} delay={i * 0.1}>
                            <Link
                              href={`/blog/${p.id}`}
                              className="glass-box"
                              style={{
                                padding: 0,
                                overflow: "hidden",
                                display: "block",
                              }}
                            >
                              <div
                                className="img-wrapper"
                                style={{ height: 200, position: "relative" }}
                              >
                                <img
                                  src={getCover(p.images)}
                                  alt={getTitle(p)}
                                  loading="lazy"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div style={{ padding: "20px" }}>
                                <h3
                                  style={{ fontWeight: "bold", color: "#5d4037" }}
                                >
                                  {getTitle(p)}
                                </h3>
                              </div>
                            </Link>
                          </ScrollReveal>
                        ))}
                      </div><button className="nav-btn next-btn" onClick={() => scrollCarousel("other-events", 1)}>&#10095;</button></div>
                    ) : (
                      <EmptyState lang={currentLang} />
                    )}
                  </JapaneseScroll>
                </ScrollReveal>
              </section>

              <section
                id="contact"
                style={{
                  padding: "80px 0",
                  marginBottom: "50px",
                  scrollMarginTop: "100px",
                }}
              >
                <ScrollReveal>
<JapaneseScroll>
                  <div
                    style={{
                      textAlign: "center",
                      maxWidth: "1000px",
                      margin: "0 auto",
                    }}
                  >
                    <h2
                      className="section-title"
                      style={{ marginBottom: "20px" }}
                    >
                      <span>
                        ✿ 11.{" "}
                        {currentLang === "vi"
                          ? "LIÊN HỆ"
                          : currentLang === "jp"
                            ? "お問い合わせ"
                            : "CONTACT"}{" "}
                        ✿
                      </span>
                    </h2>
                    <p
                      style={{
                        fontSize: "1.2rem",
                        color: "#4a3b32",
                        marginBottom: "40px",
                      }}
                    >
                      {currentLang === "vi"
                        ? "Hãy cùng tạo ra những điều tuyệt vời! ✨"
                        : currentLang === "jp"
                          ? "一緒に素晴らしいものを作りましょう！✨"
                          : "Let's create something beautiful together! ✨"}
                    </p>
                    {contactBoxes && contactBoxes.length > 0 ? (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(350px, 1fr))",
                          gap: "30px",
                          textAlign: "left",
                        }}
                      >
                        {contactBoxes.map((box, boxIndex) => (
                          <ScrollReveal key={box.id} delay={boxIndex * 0.1}>
                            <div
                              className="glass-box"
                              style={{
                                padding: "30px",
                                background: "rgba(255,255,255,0.95)",
                                height: "100%",
                              }}
                            >
                              <h3
                                style={{
                                  color: "#ff69b4",
                                  borderBottom: "2px dashed #ffc1e3",
                                  paddingBottom: "10px",
                                  marginBottom: "20px",
                                  fontSize: "1.3rem",
                                  fontWeight: "bold",
                                }}
                              >
                                ✿ {box.title}
                              </h3>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "15px",
                                }}
                              >
                                {box.items.map((item, idx) => {
                                  let content;
                                  const val = item.value;
                                  if (val.includes("@")) {
                                    content = (
                                      <a
                                        href={`mailto:${val}`}
                                        style={{
                                          color: "#5d4037",
                                          fontWeight: "bold",
                                          textDecoration: "none",
                                          transition: "0.3s",
                                        }}
                                        className="hover:text-[#ff69b4]"
                                      >
                                        {val} ✉
                                      </a>
                                    );
                                  } else if (val.startsWith("http")) {
                                    content = (
                                      <a
                                        href={val}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          color: "#007bff",
                                          fontWeight: "bold",
                                          textDecoration: "none",
                                          wordBreak: "break-all",
                                        }}
                                        className="hover:underline"
                                      >
                                        {val} ↗
                                      </a>
                                    );
                                  } else if (
                                    val.match(/^[0-9+ ]+$/) &&
                                    val.length > 8
                                  ) {
                                    content = (
                                      <a
                                        href={`tel:${val.replace(/\s/g, "")}`}
                                        style={{
                                          color: "#28a745",
                                          fontWeight: "bold",
                                          textDecoration: "none",
                                        }}
                                      >
                                        {val} 📞
                                      </a>
                                    );
                                  } else {
                                    content = (
                                      <span
                                        style={{
                                          color: "#5d4037",
                                          fontWeight: "bold",
                                        }}
                                      >
                                        {val}
                                      </span>
                                    );
                                  }
                                  return (
                                    <div
                                      key={idx}
                                      style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        borderBottom: "1px solid #fff0f5",
                                        paddingBottom: "8px",
                                      }}
                                    >
                                      <span
                                        style={{
                                          fontSize: "0.85rem",
                                          color: "#aaa",
                                          fontWeight: "bold",
                                          textTransform: "uppercase",
                                          marginRight: "10px",
                                        }}
                                      >
                                        {item.label}
                                      </span>
                                      <div style={{ textAlign: "right" }}>
                                        {content}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </ScrollReveal>
                        ))}
                      </div>
                    ) : (
                      <EmptyState lang={currentLang} />
                    )}
                  </div>
                </JapaneseScroll>
</ScrollReveal>
              </section>
            </div>
          </div>
      </main>

      {!isLoading && (
        <div style={{ position: "relative", zIndex: 99999 }}>
          <SakuraAiChatBox currentLang={currentLang} />
        </div>
      )}

      <LanguageSwitcher
        currentLang={currentLang}
        setCurrentLang={handleSetLanguage}
      />
    </>
  );
}
