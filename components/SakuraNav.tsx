"use client";

import Link from "next/link";
import { Lang } from "@/lib/data";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import { sanitizeExternalUrl } from "@/lib/security";

const NAMES: Record<Lang, string> = {
  vi: "Vũ Trí Dũng",
  en: "David Miller",
  jp: "明菜青い",
};

const TAGLINES: Record<Lang, string> = {
  vi: "Lập trình viên Đam mê ✨",
  en: "Passionate Dev ✨",
  jp: "情熱的な開発者 ✨",
};

const NAV_ITEMS = [
  "home",
  "about",
  "profile",
  "certificates",
  "career",
  "achievements",
  "skills",
  "experience",
  "projects",
  "blog",
  "gallery",
  "guestbook",
  "faq",
  "contact",
] as const;

const HOME_OBSERVED_SECTIONS = NAV_ITEMS.filter(
  (item) => item !== "faq" && item !== "guestbook",
);

const ROW_1 = NAV_ITEMS.slice(0, 7);
const ROW_2 = NAV_ITEMS.slice(7, 14);

interface NavLinkProps {
  item: string;
  t: Record<string, string | string[]>;
  currentLang: Lang;
  pathname: string;
  activeSection: string;
  onSelect: () => void;
}

function NavLink({
  item,
  t,
  currentLang,
  pathname,
  activeSection,
  onSelect,
}: NavLinkProps) {
  const getText = (key: string, fallback: string) => {
    const val = t?.[key];
    return typeof val === "string" && val ? val : fallback;
  };

  let label = getText(`nav_${item}`, item.toUpperCase());
  if (item === "certificates") label = getText("nav_cert", "CERTIFICATES");
  if (item === "experience") label = getText("nav_exp", "EXPERIENCE");
  if (item === "projects") label = getText("nav_proj", "PROJECTS");
  if (item === "faq") label = "FAQ / HELP";
  if (item === "guestbook") {
    label =
      currentLang === "vi"
        ? "SỔ LƯU BÚT 🎋"
        : currentLang === "jp"
          ? "絵馬掛け 🎋"
          : "GUESTBOOK 🎋";
  }

  let href = "";
  if (item === "home") href = "/";
  else if (item === "blog") href = "/blog";
  else if (item === "guestbook") href = "/guestbook";
  else if (item === "faq") href = "/faq";
  else href = pathname === "/" ? `#${item}` : `/#${item}`;

  const isActive = activeSection === item;

  return (
    <Link
      href={href}
      className="nav-link"
      style={isActive ? { color: "#a70000", fontWeight: "bold" } : {}}
      onClick={onSelect}
    >
      {label}
      {isActive && (
        <div
          className="nav-active-line"
          style={{
            position: "absolute",
            bottom: "-4px",
            left: "5%",
            width: "90%",
            height: "3px",
            background:
              "linear-gradient(to right, transparent, #a70000, transparent)",
            borderRadius: "2px",
          }}
        />
      )}
    </Link>
  );
}

interface TopNavProps {
  t: Record<string, string | string[]>;
  currentLang: Lang;
  setCurrentLang?: (lang: Lang) => void;
  resumeUrl?: string;
  brandName?: string;
}

export default function SakuraNav({
  t,
  currentLang,
  resumeUrl,
  brandName,
}: TopNavProps) {
  const pathname = usePathname() || "/";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrollActiveSection, setScrollActiveSection] = useState("home");

  // Derive active section directly for non-home routes to avoid setState-in-effect
  const activeSection =
    pathname !== "/"
      ? pathname.includes("/blog")
        ? "blog"
        : pathname.includes("/guestbook")
          ? "guestbook"
          : pathname.includes("/faq")
            ? "faq"
            : "home"
      : scrollActiveSection;

  useEffect(() => {
    if (pathname !== "/") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setScrollActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );

    HOME_OBSERVED_SECTIONS.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [pathname]);

  const safeResumeUrl = sanitizeExternalUrl(resumeUrl);
  const displayBrandName = brandName?.trim() || NAMES[currentLang] || NAMES.en;
  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <nav className="navbar">
      <div className="nav-left">
        <div className="nav-logo-img">
          <Image
            src="/pictures/VuTriDung.jpg"
            alt="Real Avatar"
            className="nav-real-img"
            width={50}
            height={50}
          />
          <Image
            src="/pictures/sakura_avatar.png"
            alt="Frame"
            className="nav-frame-img"
            width={50}
            height={50}
          />
        </div>

        <div
          className="nav-logo-text"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            marginLeft: "12px",
          }}
        >
          <span
            className="logo-name"
            style={{
              fontFamily:
                currentLang === "en"
                  ? "var(--font-noto-sans), sans-serif"
                  : currentLang === "jp"
                    ? "var(--font-noto-serif-jp), serif"
                    : "var(--font-noto-serif), serif",
              fontSize: "1.1rem",
              fontWeight: "bold",
              color: "#8e0000",
              lineHeight: "1.2",
              whiteSpace: "nowrap",
            }}
          >
            {displayBrandName}
          </span>
          <span
            className="logo-tag"
            style={{
              fontSize: "0.75rem",
              color: "#d4af37",
              fontWeight: "bold",
              marginTop: "2px",
            }}
          >
            {TAGLINES[currentLang] || TAGLINES.en}
          </span>
        </div>
      </div>

      {/* Menu PC */}
      <div className="nav-center desktop-only-flex">
        <div className="nav-row">
          {ROW_1.map((item) => (
            <NavLink
              key={item}
              item={item}
              t={t}
              currentLang={currentLang}
              pathname={pathname}
              activeSection={activeSection}
              onSelect={closeMenu}
            />
          ))}
        </div>
        <div
          className="nav-row"
          style={{
            borderTop: "1px solid rgba(212, 175, 55, 0.4)",
            paddingTop: "5px",
          }}
        >
          {ROW_2.map((item) => (
            <NavLink
              key={item}
              item={item}
              t={t}
              currentLang={currentLang}
              pathname={pathname}
              activeSection={activeSection}
              onSelect={closeMenu}
            />
          ))}
        </div>
      </div>

      {/* Right actions & Mobile toggle */}
      <div className="nav-right" style={{ gap: "10px" }}>
        <a
          href="https://portfolio-vutridung-hackermode.vercel.app"
          className="btn-switch-theme"
          target="_blank"
          rel="noopener noreferrer"
          title="Hacker Version"
        >
          👾 <span className="desktop-text">HACKER VER</span>
        </a>

        {safeResumeUrl ? (
          <a
            href={safeResumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cv"
            title="Download CV"
          >
            📄 <span className="desktop-text">CV ⇩</span>
          </a>
        ) : (
          <span
            className="btn-cv disabled"
            aria-disabled="true"
            style={{ opacity: 0.6, cursor: "not-allowed" }}
            title="CV chưa được cập nhật"
          >
            📄 <span className="desktop-text">CV ⇩</span>
          </span>
        )}

        <button
          type="button"
          className="mobile-menu-btn mobile-only"
          aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? "✖" : "☰"}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {isMobileMenuOpen && (
        <div className="mobile-dropdown-menu mobile-only">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item}
              item={item}
              t={t}
              currentLang={currentLang}
              pathname={pathname}
              activeSection={activeSection}
              onSelect={closeMenu}
            />
          ))}
        </div>
      )}
    </nav>
  );
}
