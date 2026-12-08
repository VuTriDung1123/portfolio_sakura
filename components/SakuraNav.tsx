"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Lang } from "@/lib/data";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";

const NAMES = {
  vi: "Vũ Trí Dũng",
  en: "David Miller",
  jp: "明菜青い",
};

const TAGLINES = {
  vi: "Lập trình viên Đam mê ✨",
  en: "Passionate Dev ✨",
  jp: "情熱的な開発者 ✨",
};

interface TopNavProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
  currentLang: Lang;
  setCurrentLang: (lang: Lang) => void;
  resumeUrl?: string;
}

export default function SakuraNav({ t, currentLang, resumeUrl }: TopNavProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // Trạng thái mở menu mobile
  
  // Khởi tạo trạng thái mục đang active dựa trên pathname hiện tại
  const [activeSection, setActiveSection] = useState(() => {
    if (pathname.includes("/blog")) return "blog";
    if (pathname.includes("/guestbook")) return "guestbook";
    if (pathname.includes("/faq")) return "faq";
    return "home";
  });

  const navItems = [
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
  ];

  // Theo dõi vị trí cuộn trang để active đúng menu
  useEffect(() => {
    // Nếu không ở trang chủ, dựa vào pathname
    if (pathname !== "/") {
      if (pathname.includes("/blog")) setActiveSection("blog");
      else if (pathname.includes("/guestbook")) setActiveSection("guestbook");
      else if (pathname.includes("/faq")) setActiveSection("faq");
      return;
    }

    // Nếu ở trang chủ, dùng Intersection Observer để theo dõi các thẻ section
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" } // Kích hoạt khi section cuộn đến gần giữa màn hình
    );

    const sections = navItems.filter(item => !["blog", "faq", "guestbook"].includes(item));
    sections.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [pathname]);

  const row1 = navItems.slice(0, 7);
  const row2 = navItems.slice(7, 14);

  const NavLink = ({ item }: { item: string }) => {
    let label = t[`nav_${item}`] || item.toUpperCase();
    if (item === "certificates") label = t.nav_cert || "CERTIFICATES";
    if (item === "experience") label = t.nav_exp || "EXPERIENCE";
    if (item === "projects") label = t.nav_proj || "PROJECTS";
    if (item === "faq") label = "FAQ / HELP";
    if (item === "guestbook") label = currentLang === "vi" ? "SỔ LƯU BÚT 🎋" : currentLang === "jp" ? "絵馬掛け 🎋" : "GUESTBOOK 🎋";

    let href = "";
    if (item === "home") href = "/";
    else if (item === "blog") href = "/blog";
    else if (item === "guestbook") href = "/guestbook";
    else if (item === "faq") href = "/faq";
    else href = pathname === "/" ? `#${item}` : `/#${item}`;

    // Kiểm tra active dựa trên state activeSection thay vì href
    const isActive = activeSection === item;

    return (
      <Link
        href={href}
        className="nav-link"
        style={isActive ? { color: "#a70000", fontWeight: "bold" } : {}}
        onClick={() => setIsMobileMenuOpen(false)} // Đóng menu khi click vào link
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
              background: "linear-gradient(to right, transparent, #a70000, transparent)",
              borderRadius: "2px",
            }}
          ></div>
        )}
      </Link>
    );
  };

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
                  ? "inherit"
                  : currentLang === "jp"
                    ? "'Noto Serif JP', serif"
                    : "'Noto Serif', serif",
              fontSize: "1.1rem",
              fontWeight: "bold",
              color: "#8e0000", /* Deep Lacquer Red */
              lineHeight: "1.2",
              whiteSpace: "nowrap",
            }}
          >
            {NAMES[currentLang]}
          </span>
          <span
            className="logo-tag"
            style={{
              fontSize: "0.75rem",
              color: "#d4af37", /* Japanese Gold */
              fontWeight: "bold",
              marginTop: "2px",
            }}
          >
            {TAGLINES[currentLang]}
          </span>
        </div>
      </div>

      {/* Menu PC */}
      <div className="nav-center desktop-only-flex">
        <div className="nav-row">
          {row1.map((i) => (
            <NavLink key={i} item={i} />
          ))}
        </div>
        <div
          className="nav-row"
          style={{
            borderTop: "1px solid rgba(212, 175, 55, 0.4)", /* Subtle Gold Divider */
            paddingTop: "5px",
          }}
        >
          {row2.map((i) => (
            <NavLink key={i} item={i} />
          ))}
        </div>
      </div>

      {/* Nút bên phải & Nút mở Menu Mobile */}
      <div className="nav-right" style={{ gap: "10px" }}>
        <a
          href="https://portfolio-vutridung-hackermode.vercel.app"
          className="btn-switch-theme"
          target="_blank"
          title="Hacker Version"
        >
          👾 <span className="desktop-text">HACKER VER</span>
        </a>
        <a
          href={resumeUrl || "#"}
          target="_blank"
          className="btn-cv"
          title="Download CV"
        >
          📄 <span className="desktop-text">CV ⇩</span>
        </a>

        {/* Nút Hamburger chỉ hiện trên Mobile */}
        <button
          className="mobile-menu-btn mobile-only"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? "✖" : "☰"}
        </button>
      </div>

      {/* Menu Dropdown cho Mobile */}
      {isMobileMenuOpen && (
        <div className="mobile-dropdown-menu mobile-only">
          {navItems.map((i) => (
            <NavLink key={i} item={i} />
          ))}
        </div>
      )}
    </nav>
  );
}
