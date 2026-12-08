"use client";

import { useState, useEffect, useRef } from "react";
import SakuraFalling from "@/components/SakuraFalling";
import {
  createPost,
  deletePost,
  getAllPosts,
  updatePost,
  getSectionContent,
  saveSectionContent,
  getAnalyticsData,
  getGuestbookEntries,
  deleteGuestbookEntry,
} from "@/lib/actions";
import { formatDateStable, formatDateTimeStable } from "@/lib/format";
import dynamic from "next/dynamic";
import { useSession, signIn, signOut } from "next-auth/react";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

// --- TYPES ---
interface Post {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  tag: string | null;
  contentVi: string;
  contentEn: string;
  contentJp: string;
  images: string;
  createdAt: Date | string;
}
interface SectionBox {
  id: string;
  title: string;
  items: { label: string; value: string }[];
}
interface SectionData {
  contentEn: string;
  contentVi: string;
  contentJp: string;
}
interface HeroData {
  fullName: string;
  nickName1: string;
  nickName2: string;
  avatarUrl: string;
  greeting: string;
  description: string;
  typewriter: string;
}
interface ConfigData {
  resumeUrl: string;
  isOpenForWork: boolean;
}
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
interface FaqItem {
  q: string;
  a: string;
}
interface AiProfile {
  roleName: string;
  tone: string;
  customStory: string;
  systemPromptOverride: string;
}
interface AiConfigData {
  hacker: AiProfile;
  sakura: AiProfile;
}
interface ChatLog {
  id: string;
  mode: string;
  message: string;
  response: string;
  createdAt: Date | string;
}
interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  icon: string;
  row: number;
  col: number;
  createdAt: Date | string;
}

const DEFAULT_HERO: HeroData = {
  fullName: "Vũ Trí Dũng",
  nickName1: "David Miller",
  nickName2: "Akina Aoi",
  avatarUrl: "",
  greeting: "Hi, I am",
  description: "",
  typewriter: '["Developer", "Student"]',
};

const DEFAULT_AI_CONFIG: AiConfigData = {
  hacker: {
    roleName: "System Administrator",
    tone: "Logical, Cool, Concise",
    customStory: "",
    systemPromptOverride: "",
  },
  sakura: {
    roleName: "Sakura Assistant",
    tone: "Friendly, Cute, Helpful",
    customStory: "",
    systemPromptOverride: "",
  },
};

function makeClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function parseJsonArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

// --- STYLES ---
const s = {
  layout: {
    display: "flex",
    height: "100vh",
    overflow: "hidden",
    fontFamily: "var(--font-noto-sans), sans-serif",
    background: "#fff9fb",
  },
  sidebar: {
    width: "260px",
    background: "linear-gradient(180deg, #ff69b4 0%, #ff8da1 100%)",
    color: "white",
    display: "flex",
    flexDirection: "column" as const,
    padding: "30px 20px",
    boxShadow: "4px 0 20px rgba(255,105,180,0.2)",
    zIndex: 10,
  },
  mainContent: {
    flex: 1,
    overflowY: "auto" as const,
    padding: "40px 50px",
  },
  card: {
    background: "white",
    padding: "30px",
    borderRadius: "20px",
    boxShadow: "0 10px 30px rgba(255,105,180,0.08)",
    marginBottom: "30px",
    border: "1px solid #ffe4e1",
  },
  title: {
    fontSize: "1.8rem",
    color: "#d81b60",
    fontWeight: "900",
    margin: 0,
  },
  subTitle: {
    fontSize: "1.2rem",
    color: "#5d4037",
    fontWeight: "bold",
    marginBottom: "20px",
    borderLeft: "5px solid #ff69b4",
    paddingLeft: "12px",
  },
  input: {
    width: "100%",
    padding: "12px 15px",
    borderRadius: "12px",
    border: "2px solid #ffc1e3",
    outline: "none",
    marginBottom: "15px",
    fontSize: "0.95rem",
    color: "#5d4037",
    transition: "0.3s",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontWeight: "bold",
    color: "#8d6e63",
    fontSize: "0.85rem",
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
  },
  btnPrimary: {
    background: "linear-gradient(135deg, #ff69b4, #d81b60)",
    color: "white",
    padding: "12px 25px",
    borderRadius: "30px",
    border: "none",
    cursor: "pointer",
    fontWeight: "bold",
    boxShadow: "0 4px 15px rgba(255,105,180,0.4)",
    transition: "all 0.3s",
  },
  btnSecondary: {
    background: "white",
    color: "#d81b60",
    border: "2px solid #ff69b4",
    padding: "10px 20px",
    borderRadius: "30px",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "all 0.3s",
  },
  btnDelete: {
    background: "#fff0f5",
    color: "#d81b60",
    border: "1px solid #ffc1e3",
    padding: "6px 12px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "0.8rem",
    fontWeight: "bold",
    transition: "0.2s",
  },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "25px" },
  grid3: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
    gap: "25px",
  },
  itemBox: {
    background: "#fffafc",
    padding: "20px",
    borderRadius: "15px",
    marginBottom: "15px",
    border: "1px dashed #ffc1e3",
  },
  navBtn: {
    width: "100%",
    padding: "12px 15px",
    marginBottom: "10px",
    borderRadius: "12px",
    border: "none",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1rem",
    textAlign: "left" as const,
    transition: "0.3s",
  },
};

// --- IMMUTABLE SUB-COMPONENTS ---
const BoxEditor = ({
  lang,
  data,
  onUpdate,
  titleLabel,
}: {
  lang: string;
  data: SectionBox[];
  onUpdate: (d: SectionBox[]) => void;
  titleLabel: string;
}) => (
  <div style={s.card}>
    <h3 style={s.subTitle}>
      {titleLabel} ({lang})
    </h3>
    {data.map((box, bIdx) => (
      <div key={box.id || bIdx} style={s.itemBox}>
        <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
          <input
            value={box.title}
            onChange={(e) =>
              onUpdate(
                data.map((b, idx) =>
                  idx === bIdx ? { ...b, title: e.target.value } : b,
                ),
              )
            }
            style={{
              ...s.input,
              fontWeight: "bold",
              color: "#ff69b4",
              marginBottom: 0,
            }}
            placeholder="Group Title"
          />
          <button
            type="button"
            onClick={() => onUpdate(data.filter((_, idx) => idx !== bIdx))}
            style={s.btnDelete}
          >
            X
          </button>
        </div>
        {(Array.isArray(box.items) ? box.items : []).map((it, iIdx) => (
          <div
            key={iIdx}
            style={{ display: "flex", gap: "10px", marginBottom: "10px" }}
          >
            <input
              value={it.label}
              onChange={(e) =>
                onUpdate(
                  data.map((b, idx) =>
                    idx === bIdx
                      ? {
                          ...b,
                          items: b.items.map((item, j) =>
                            j === iIdx ? { ...item, label: e.target.value } : item,
                          ),
                        }
                      : b,
                  ),
                )
              }
              style={{ ...s.input, flex: 1, marginBottom: 0 }}
              placeholder="Label"
            />
            <input
              value={it.value}
              onChange={(e) =>
                onUpdate(
                  data.map((b, idx) =>
                    idx === bIdx
                      ? {
                          ...b,
                          items: b.items.map((item, j) =>
                            j === iIdx ? { ...item, value: e.target.value } : item,
                          ),
                        }
                      : b,
                  ),
                )
              }
              style={{ ...s.input, flex: 2, marginBottom: 0 }}
              placeholder="Value"
            />
            <button
              type="button"
              onClick={() =>
                onUpdate(
                  data.map((b, idx) =>
                    idx === bIdx
                      ? { ...b, items: b.items.filter((_, j) => j !== iIdx) }
                      : b,
                  ),
                )
              }
              style={s.btnDelete}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onUpdate(
              data.map((b, idx) =>
                idx === bIdx
                  ? { ...b, items: [...(b.items || []), { label: "", value: "" }] }
                  : b,
              ),
            )
          }
          style={{
            fontSize: "0.85rem",
            color: "#ff69b4",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontWeight: "bold",
            padding: "5px",
          }}
        >
          + Add Item
        </button>
      </div>
    ))}
    <button
      type="button"
      onClick={() =>
        onUpdate([...data, { id: makeClientId(), title: "New Group", items: [] }])
      }
      style={{
        width: "100%",
        padding: "12px",
        border: "2px dashed #ffc1e3",
        background: "none",
        color: "#ff69b4",
        borderRadius: "12px",
        cursor: "pointer",
        fontWeight: "bold",
      }}
    >
      + ADD GROUP
    </button>
  </div>
);

const ExpEditor = ({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: ExpGroup[];
  onUpdate: (d: ExpGroup[]) => void;
}) => (
  <div style={s.card}>
    <h3 style={s.subTitle}>EXPERIENCE ({lang})</h3>
    {data.map((g, gIdx) => (
      <div
        key={g.id || gIdx}
        style={{
          marginBottom: "25px",
          borderLeft: "4px solid #ff69b4",
          paddingLeft: "20px",
        }}
      >
        <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
          <input
            value={g.title}
            onChange={(e) =>
              onUpdate(
                data.map((group, idx) =>
                  idx === gIdx ? { ...group, title: e.target.value } : group,
                ),
              )
            }
            style={{
              ...s.input,
              fontSize: "1.1rem",
              fontWeight: "bold",
              marginBottom: 0,
            }}
            placeholder="Category"
          />
          <button
            type="button"
            onClick={() => onUpdate(data.filter((_, idx) => idx !== gIdx))}
            style={s.btnDelete}
          >
            DEL
          </button>
        </div>
        {(Array.isArray(g.items) ? g.items : []).map((it, iIdx) => (
          <div
            key={it.id || iIdx}
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "12px",
              marginBottom: "15px",
              boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
              border: "1px solid #ffe4e1",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 2fr",
                gap: "15px",
              }}
            >
              <input
                value={it.time}
                onChange={(e) =>
                  onUpdate(
                    data.map((group, idx) =>
                      idx === gIdx
                        ? {
                            ...group,
                            items: group.items.map((item, j) =>
                              j === iIdx ? { ...item, time: e.target.value } : item,
                            ),
                          }
                        : group,
                    ),
                  )
                }
                style={s.input}
                placeholder="Time"
              />
              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  value={it.role}
                  onChange={(e) =>
                    onUpdate(
                      data.map((group, idx) =>
                        idx === gIdx
                          ? {
                              ...group,
                              items: group.items.map((item, j) =>
                                j === iIdx ? { ...item, role: e.target.value } : item,
                              ),
                            }
                          : group,
                      ),
                    )
                  }
                  style={{ ...s.input, fontWeight: "bold" }}
                  placeholder="Role"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(
                      data.map((group, idx) =>
                        idx === gIdx
                          ? {
                              ...group,
                              items: group.items.filter((_, j) => j !== iIdx),
                            }
                          : group,
                      ),
                    )
                  }
                  style={{ ...s.btnDelete, height: "46px" }}
                >
                  ×
                </button>
              </div>
            </div>
            <textarea
              value={(Array.isArray(it.details) ? it.details : []).join("\n")}
              onChange={(e) =>
                onUpdate(
                  data.map((group, idx) =>
                    idx === gIdx
                      ? {
                          ...group,
                          items: group.items.map((item, j) =>
                            j === iIdx
                              ? { ...item, details: e.target.value.split("\n") }
                              : item,
                          ),
                        }
                      : group,
                  ),
                )
              }
              style={{
                ...s.input,
                height: "100px",
                fontFamily: "monospace",
                fontSize: "0.85rem",
              }}
              placeholder="- Detail"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onUpdate(
              data.map((group, idx) =>
                idx === gIdx
                  ? {
                      ...group,
                      items: [
                        ...(group.items || []),
                        { id: makeClientId(), time: "", role: "", details: [] },
                      ],
                    }
                  : group,
              ),
            )
          }
          style={{
            fontSize: "0.85rem",
            color: "#ff69b4",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          + Add Job
        </button>
      </div>
    ))}
    <button
      type="button"
      onClick={() =>
        onUpdate([...data, { id: makeClientId(), title: "New", items: [] }])
      }
      style={{
        width: "100%",
        padding: "12px",
        border: "2px dashed #ffc1e3",
        background: "none",
        color: "#ff69b4",
        borderRadius: "12px",
        cursor: "pointer",
        fontWeight: "bold",
      }}
    >
      + ADD CATEGORY
    </button>
  </div>
);

const FaqEditor = ({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: FaqItem[];
  onUpdate: (d: FaqItem[]) => void;
}) => (
  <div style={s.card}>
    <h3 style={s.subTitle}>FAQ ({lang})</h3>
    {data.map((it, idx) => (
      <div key={idx} style={s.itemBox}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "5px",
          }}
        >
          <label style={s.label}>Q</label>
          <button
            type="button"
            onClick={() => onUpdate(data.filter((_, j) => j !== idx))}
            style={s.btnDelete}
          >
            ×
          </button>
        </div>
        <input
          value={it.q}
          onChange={(e) =>
            onUpdate(
              data.map((item, j) =>
                j === idx ? { ...item, q: e.target.value } : item,
              ),
            )
          }
          style={{ ...s.input, fontWeight: "bold", color: "#ff69b4" }}
        />
        <label style={s.label}>A</label>
        <textarea
          value={it.a}
          onChange={(e) =>
            onUpdate(
              data.map((item, j) =>
                j === idx ? { ...item, a: e.target.value } : item,
              ),
            )
          }
          style={{ ...s.input, height: "80px" }}
        />
      </div>
    ))}
    <button
      type="button"
      onClick={() => onUpdate([...data, { q: "", a: "" }])}
      style={{
        width: "100%",
        padding: "12px",
        border: "2px dashed #ffc1e3",
        background: "none",
        color: "#ff69b4",
        borderRadius: "12px",
        cursor: "pointer",
        fontWeight: "bold",
      }}
    >
      + ADD QUESTION
    </button>
  </div>
);

const HeroEditor = ({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: HeroData;
  onUpdate: (field: keyof HeroData, val: string) => void;
}) => (
  <div style={s.card}>
    <h3 style={s.subTitle}>HERO ({lang})</h3>
    <div>
      <label style={s.label}>Greeting</label>
      <input
        value={data.greeting}
        onChange={(e) => onUpdate("greeting", e.target.value)}
        style={s.input}
      />
    </div>
    <div>
      <label style={s.label}>Full Name</label>
      <input
        value={data.fullName}
        onChange={(e) => onUpdate("fullName", e.target.value)}
        style={s.input}
      />
    </div>
    <div style={{ display: "flex", gap: "15px" }}>
      <div style={{ flex: 1 }}>
        <label style={s.label}>Nick 1</label>
        <input
          value={data.nickName1}
          onChange={(e) => onUpdate("nickName1", e.target.value)}
          style={s.input}
        />
      </div>
      <div style={{ flex: 1 }}>
        <label style={s.label}>Nick 2</label>
        <input
          value={data.nickName2}
          onChange={(e) => onUpdate("nickName2", e.target.value)}
          style={s.input}
        />
      </div>
    </div>
    <div>
      <label style={s.label}>Typewriter (JSON Array)</label>
      <input
        value={data.typewriter}
        onChange={(e) => onUpdate("typewriter", e.target.value)}
        style={s.input}
        placeholder='["Dev", "Student"]'
      />
    </div>
    <div>
      <label style={s.label}>Description</label>
      <textarea
        value={data.description}
        onChange={(e) => onUpdate("description", e.target.value)}
        style={{ ...s.input, height: "100px" }}
      />
    </div>
    <div>
      <label style={s.label}>Avatar URL (https:// or /pictures/...)</label>
      <input
        value={data.avatarUrl}
        onChange={(e) => onUpdate("avatarUrl", e.target.value)}
        style={s.input}
      />
    </div>
  </div>
);

const AiConfigEditor = ({
  data,
  onUpdate,
}: {
  data: AiConfigData;
  onUpdate: (theme: "hacker" | "sakura", f: keyof AiProfile, v: string) => void;
}) => (
  <div style={s.card}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "15px",
        marginBottom: "25px",
        borderBottom: "2px solid #ffe4e1",
        paddingBottom: "15px",
      }}
    >
      <span style={{ fontSize: "2.5rem" }}>🧠</span>
      <h3 style={s.title}>DUAL CORE AI CONFIG</h3>
    </div>
    <p style={{ color: "#8d6e63", fontSize: "0.9rem", marginBottom: "20px" }}>
      Lưu ý bảo mật: Không lưu mật khẩu, API key hoặc thông tin nhạy cảm thật vào
      system prompt của AI.
    </p>
    <div style={s.grid2}>
      <div
        style={{ borderRight: "1px dashed #ffc1e3", paddingRight: "25px" }}
      >
        <h4
          style={{
            ...s.subTitle,
            color: "#333",
            borderLeft: "5px solid #333",
          }}
        >
          [ HACKER_MODE ]
        </h4>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>ROLE NAME</label>
          <input
            value={data?.hacker?.roleName || ""}
            onChange={(e) => onUpdate("hacker", "roleName", e.target.value)}
            style={s.input}
            placeholder="e.g. Cyber Security AI"
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>TONE</label>
          <input
            value={data?.hacker?.tone || ""}
            onChange={(e) => onUpdate("hacker", "tone", e.target.value)}
            style={s.input}
            placeholder="e.g. Cold, Logical"
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>BACKGROUND NOTES / STORY</label>
          <textarea
            value={data?.hacker?.customStory || ""}
            onChange={(e) => onUpdate("hacker", "customStory", e.target.value)}
            style={{ ...s.input, height: "120px" }}
            placeholder="Additional persona context..."
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>SYSTEM PROMPT OVERRIDE</label>
          <textarea
            value={data?.hacker?.systemPromptOverride || ""}
            onChange={(e) =>
              onUpdate("hacker", "systemPromptOverride", e.target.value)
            }
            style={{ ...s.input, height: "90px" }}
            placeholder="Optional extra rules for Hacker mode..."
          />
        </div>
      </div>
      <div style={{ paddingLeft: "15px" }}>
        <h4 style={s.subTitle}>✿ SAKURA_MODE ✿</h4>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>ROLE NAME</label>
          <input
            value={data?.sakura?.roleName || ""}
            onChange={(e) => onUpdate("sakura", "roleName", e.target.value)}
            style={s.input}
            placeholder="e.g. Sakura Assistant"
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>TONE</label>
          <input
            value={data?.sakura?.tone || ""}
            onChange={(e) => onUpdate("sakura", "tone", e.target.value)}
            style={s.input}
            placeholder="e.g. Cute, Friendly"
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>BACKGROUND NOTES / STORY</label>
          <textarea
            value={data?.sakura?.customStory || ""}
            onChange={(e) => onUpdate("sakura", "customStory", e.target.value)}
            style={{ ...s.input, height: "120px" }}
            placeholder="Additional persona context..."
          />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={s.label}>SYSTEM PROMPT OVERRIDE</label>
          <textarea
            value={data?.sakura?.systemPromptOverride || ""}
            onChange={(e) =>
              onUpdate("sakura", "systemPromptOverride", e.target.value)
            }
            style={{ ...s.input, height: "90px" }}
            placeholder="Optional extra rules for Sakura mode..."
          />
        </div>
      </div>
    </div>
  </div>
);

// --- MAIN PAGE ---
export default function AdminPage() {
  const { status } = useSession();
  const isAuth = status === "authenticated";
  const [activeTab, setActiveTab] = useState<
    "blog" | "content" | "guestbook" | "analytics"
  >("blog");

  // LOGIN STATES
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // BLOG STATES
  const [posts, setPosts] = useState<Post[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [tag, setTag] = useState("my_confessions");
  const [images, setImages] = useState<string[]>([]);
  const [isBlogSaving, setIsBlogSaving] = useState(false);
  const [blogMsg, setBlogMsg] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const [blogContentVi, setBlogContentVi] = useState("");
  const [blogContentEn, setBlogContentEn] = useState("");
  const [blogContentJp, setBlogContentJp] = useState("");

  // SECTION STATES
  const [sectionKey, setSectionKey] = useState("about");
  const [msg, setMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [secEn, setSecEn] = useState("");
  const [secVi, setSecVi] = useState("");
  const [secJp, setSecJp] = useState("");

  const [boxesEn, setBoxesEn] = useState<SectionBox[]>([]);
  const [boxesVi, setBoxesVi] = useState<SectionBox[]>([]);
  const [boxesJp, setBoxesJp] = useState<SectionBox[]>([]);

  const [heroEn, setHeroEn] = useState<HeroData>(DEFAULT_HERO);
  const [heroVi, setHeroVi] = useState<HeroData>(DEFAULT_HERO);
  const [heroJp, setHeroJp] = useState<HeroData>(DEFAULT_HERO);
  const [config, setConfig] = useState<ConfigData>({
    resumeUrl: "",
    isOpenForWork: true,
  });
  const [expEn, setExpEn] = useState<ExpGroup[]>([]);
  const [expVi, setExpVi] = useState<ExpGroup[]>([]);
  const [expJp, setExpJp] = useState<ExpGroup[]>([]);
  const [faqEn, setFaqEn] = useState<FaqItem[]>([]);
  const [faqVi, setFaqVi] = useState<FaqItem[]>([]);
  const [faqJp, setFaqJp] = useState<FaqItem[]>([]);
  const [aiConfig, setAiConfig] = useState<AiConfigData>(DEFAULT_AI_CONFIG);

  // GUESTBOOK MODERATION STATES
  const [guestbookEntries, setGuestbookEntries] = useState<GuestbookEntry[]>([]);

  // ANALYTICS STATES
  const [totalVisits, setTotalVisits] = useState(0);
  const [langCount, setLangCount] = useState<Record<string, number>>({
    vi: 0,
    en: 0,
    jp: 0,
  });
  const [chatLogs, setChatLogs] = useState<ChatLog[]>([]);

  const isBoxSection = ["profile", "contact", "skills"].includes(sectionKey);
  const isExpSection = sectionKey === "experience";
  const isHeroSection = sectionKey === "hero";
  const isConfigSection = sectionKey === "global_config";
  const isFaqSection = sectionKey === "faq_data";
  const isAiConfigSection = sectionKey === "ai_config";

  useEffect(() => {
    return () => {
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, []);

  // Only load posts once authenticated
  useEffect(() => {
    if (!isAuth) return;
    let cancelled = false;
    getAllPosts()
      .then((data) => {
        if (!cancelled) setPosts(data as unknown as Post[]);
      })
      .catch((err) => console.error("Failed to load posts:", err));
    return () => {
      cancelled = true;
    };
  }, [isAuth]);

  // LOAD GUESTBOOK
  useEffect(() => {
    if (!isAuth || activeTab !== "guestbook") return;
    let cancelled = false;
    getGuestbookEntries()
      .then((data) => {
        if (!cancelled) setGuestbookEntries(data as unknown as GuestbookEntry[]);
      })
      .catch((err) => console.error("Failed to load guestbook:", err));
    return () => {
      cancelled = true;
    };
  }, [activeTab, isAuth]);

  // LOAD ANALYTICS
  useEffect(() => {
    if (!isAuth || activeTab !== "analytics") return;
    let cancelled = false;
    getAnalyticsData()
      .then((data) => {
        if (!cancelled) {
          setTotalVisits(data.totalVisits);
          setLangCount(data.langCounts);
          setChatLogs(data.chatLogs as unknown as ChatLog[]);
        }
      })
      .catch((err) => console.error("Failed to load analytics:", err));
    return () => {
      cancelled = true;
    };
  }, [activeTab, isAuth]);

  // LOAD SECTIONS (with cancellation to prevent race conditions on rapid switching)
  useEffect(() => {
    if (!isAuth || activeTab !== "content") return;
    let cancelled = false;

    const fetchSection = async () => {
      setMsg("🌸 Loading data...");
      try {
        const data = await getSectionContent(sectionKey);
        if (cancelled) return;

        if (data) {
          const typedData = data as unknown as SectionData;
          if (isExpSection) {
            setExpEn(parseJsonArray<ExpGroup>(typedData.contentEn));
            setExpVi(parseJsonArray<ExpGroup>(typedData.contentVi));
            setExpJp(parseJsonArray<ExpGroup>(typedData.contentJp));
          } else if (isBoxSection) {
            setBoxesEn(parseJsonArray<SectionBox>(typedData.contentEn));
            setBoxesVi(parseJsonArray<SectionBox>(typedData.contentVi));
            setBoxesJp(parseJsonArray<SectionBox>(typedData.contentJp));
          } else if (isHeroSection) {
            try {
              setHeroEn({ ...DEFAULT_HERO, ...JSON.parse(typedData.contentEn) });
            } catch {
              setHeroEn(DEFAULT_HERO);
            }
            try {
              setHeroVi({ ...DEFAULT_HERO, ...JSON.parse(typedData.contentVi) });
            } catch {
              setHeroVi(DEFAULT_HERO);
            }
            try {
              setHeroJp({ ...DEFAULT_HERO, ...JSON.parse(typedData.contentJp) });
            } catch {
              setHeroJp(DEFAULT_HERO);
            }
          } else if (isConfigSection) {
            try {
              const p = JSON.parse(typedData.contentEn) as Partial<ConfigData>;
              setConfig({
                resumeUrl: p.resumeUrl || "",
                isOpenForWork: p.isOpenForWork ?? true,
              });
            } catch {
              setConfig({ resumeUrl: "", isOpenForWork: true });
            }
          } else if (isFaqSection) {
            setFaqEn(parseJsonArray<FaqItem>(typedData.contentEn));
            setFaqVi(parseJsonArray<FaqItem>(typedData.contentVi));
            setFaqJp(parseJsonArray<FaqItem>(typedData.contentJp));
          } else if (isAiConfigSection) {
            try {
              const parsed = JSON.parse(typedData.contentEn) as Partial<AiConfigData>;
              setAiConfig({
                hacker: { ...DEFAULT_AI_CONFIG.hacker, ...(parsed.hacker || {}) },
                sakura: { ...DEFAULT_AI_CONFIG.sakura, ...(parsed.sakura || {}) },
              });
            } catch {
              setAiConfig(DEFAULT_AI_CONFIG);
            }
          } else {
            setSecEn(typedData.contentEn || "");
            setSecVi(typedData.contentVi || "");
            setSecJp(typedData.contentJp || "");
          }
        } else {
          setSecEn("");
          setSecVi("");
          setSecJp("");
          setBoxesEn([]);
          setBoxesVi([]);
          setBoxesJp([]);
          setExpEn([]);
          setExpVi([]);
          setExpJp([]);
          setFaqEn([]);
          setFaqVi([]);
          setFaqJp([]);
          setHeroEn(DEFAULT_HERO);
          setHeroVi(DEFAULT_HERO);
          setHeroJp(DEFAULT_HERO);
          setConfig({ resumeUrl: "", isOpenForWork: true });
          setAiConfig(DEFAULT_AI_CONFIG);
        }
        setMsg("");
      } catch (error) {
        if (!cancelled) {
          console.error(error);
          setMsg("Error loading section!");
        }
      }
    };

    fetchSection();
    return () => {
      cancelled = true;
    };
  }, [
    isAuth,
    sectionKey,
    activeTab,
    isBoxSection,
    isHeroSection,
    isConfigSection,
    isExpSection,
    isFaqSection,
    isAiConfigSection,
  ]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoggingIn) return;
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const formData = new FormData(e.currentTarget);
      const username = String(formData.get("username") ?? "").trim();
      const password = String(formData.get("password") ?? "");

      const res = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (res?.error) {
        setLoginError("Sai tài khoản, mật khẩu hoặc thử quá nhiều lần. 🌸");
      }
    } catch {
      setLoginError("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  const addLinkField = () => setImages((prev) => [...prev, ""]);
  const removeLinkField = (index: number) =>
    setImages((prev) => prev.filter((_, i) => i !== index));
  const updateLinkField = (index: number, val: string) =>
    setImages((prev) => prev.map((item, i) => (i === index ? val : item)));

  const resetBlogForm = () => {
    setEditingPost(null);
    setTag("my_confessions");
    setImages([]);
    setBlogContentVi("");
    setBlogContentEn("");
    setBlogContentJp("");
    setFormResetKey((k) => k + 1);
  };

  async function handleBlogSubmit(formData: FormData) {
    if (isBlogSaving) return;
    setIsBlogSaving(true);
    setBlogMsg(null);

    try {
      const jsonImages = JSON.stringify(
        images.map((img) => img.trim()).filter((img) => img !== ""),
      );
      formData.set("images", jsonImages);
      formData.set("contentVi", blogContentVi);
      formData.set("contentEn", blogContentEn);
      formData.set("contentJp", blogContentJp);

      const res = editingPost
        ? await updatePost(formData)
        : await createPost(formData);

      if (!res?.success) {
        setBlogMsg({
          text: res?.error || "Lưu bài viết thất bại. Dữ liệu vẫn được giữ nguyên.",
          isError: true,
        });
        return;
      }

      resetBlogForm();
      setPosts((await getAllPosts()) as unknown as Post[]);
      setBlogMsg({ text: "Đã lưu bài viết thành công! 🌸", isError: false });
    } catch (error) {
      console.error("Blog save failed:", error);
      setBlogMsg({
        text: "Phiên đăng nhập đã hết hạn hoặc lỗi server. Vui lòng đăng nhập lại.",
        isError: true,
      });
    } finally {
      setIsBlogSaving(false);
    }
  }

  function startEdit(post: Post) {
    setEditingPost(post);
    setTag(post.tag || "my_confessions");
    setBlogContentVi(post.contentVi || "");
    setBlogContentEn(post.contentEn || "");
    setBlogContentJp(post.contentJp || "");
    setImages(parseJsonArray<string>(post.images));
    setBlogMsg(null);
    document
      .querySelector(".main-scroll-area")
      ?.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this post?")) return;
    try {
      const res = await deletePost(id);
      if (!res?.success) {
        setBlogMsg({
          text: res?.error || "Không thể xóa bài viết.",
          isError: true,
        });
        return;
      }
      if (editingPost?.id === id) resetBlogForm();
      setPosts((await getAllPosts()) as unknown as Post[]);
    } catch (error) {
      console.error("Delete post failed:", error);
      setBlogMsg({
        text: "Lỗi xác thực hoặc lỗi server khi xóa bài viết.",
        isError: true,
      });
    }
  }

  async function handleDeleteGuestbook(id: string) {
    if (!confirm("Xóa lời nhắn lưu bút này?")) return;
    try {
      const res = await deleteGuestbookEntry(id);
      if (res?.success) {
        setGuestbookEntries((prev) => prev.filter((item) => item.id !== id));
      } else {
        alert(res?.error || "Không thể xóa lời nhắn.");
      }
    } catch {
      alert("Lỗi xác thực hoặc lỗi server khi xóa.");
    }
  }

  const updateHero = (
    lang: "en" | "vi" | "jp",
    field: keyof HeroData,
    val: string,
  ) => {
    const setter =
      lang === "en" ? setHeroEn : lang === "vi" ? setHeroVi : setHeroJp;
    setter((prev) => ({ ...prev, [field]: val }));
  };

  const updateAiConfig = (
    theme: "hacker" | "sakura",
    field: keyof AiProfile,
    val: string,
  ) => {
    setAiConfig((prev) => ({
      ...prev,
      [theme]: { ...prev[theme], [field]: val },
    }));
  };

  async function handleSectionSubmit(formData: FormData) {
    if (isSaving) return;
    setIsSaving(true);
    setMsg("Saving...");

    try {
      if (isExpSection) {
        formData.set("contentEn", JSON.stringify(expEn));
        formData.set("contentVi", JSON.stringify(expVi));
        formData.set("contentJp", JSON.stringify(expJp));
      } else if (isBoxSection) {
        formData.set("contentEn", JSON.stringify(boxesEn));
        formData.set("contentVi", JSON.stringify(boxesVi));
        formData.set("contentJp", JSON.stringify(boxesJp));
      } else if (isHeroSection) {
        formData.set("contentEn", JSON.stringify(heroEn));
        formData.set("contentVi", JSON.stringify(heroVi));
        formData.set("contentJp", JSON.stringify(heroJp));
      } else if (isConfigSection) {
        formData.set("contentEn", JSON.stringify(config));
        formData.set("contentVi", "");
        formData.set("contentJp", "");
      } else if (isFaqSection) {
        formData.set("contentEn", JSON.stringify(faqEn));
        formData.set("contentVi", JSON.stringify(faqVi));
        formData.set("contentJp", JSON.stringify(faqJp));
      } else if (isAiConfigSection) {
        formData.set("contentEn", JSON.stringify(aiConfig));
        formData.set("contentVi", "");
        formData.set("contentJp", "");
      } else {
        formData.set("contentEn", secEn);
        formData.set("contentVi", secVi);
        formData.set("contentJp", secJp);
      }

      const res = await saveSectionContent(formData);
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);

      if (res.success) {
        setMsg("Saved! 🌸");
        msgTimerRef.current = setTimeout(() => setMsg(""), 3000);
      } else {
        setMsg(res.error || "Failed!");
      }
    } catch (error) {
      console.error("Save section failed:", error);
      setMsg("Unauthorized or server error!");
    } finally {
      setIsSaving(false);
    }
  }

  if (status === "loading") {
    return (
      <div
        style={{
          display: "flex",
          height: "100vh",
          justifyContent: "center",
          alignItems: "center",
          background: "#fff9fb",
        }}
      >
        <h2 style={{ color: "#ff69b4" }}>Checking credentials... 🌸</h2>
      </div>
    );
  }

  if (!isAuth) {
    return (
      <div
        style={{
          display: "flex",
          height: "100vh",
          justifyContent: "center",
          alignItems: "center",
          background: "#fff9fb",
          padding: "20px",
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{ ...s.card, width: "100%", maxWidth: "400px", textAlign: "center" }}
        >
          <h1 style={{ ...s.title, marginBottom: "20px" }}>🌸 ADMIN LOGIN</h1>
          <input
            name="username"
            placeholder="Username"
            autoComplete="username"
            required
            maxLength={64}
            style={s.input}
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            maxLength={128}
            style={s.input}
          />
          {loginError && (
            <p
              style={{
                color: "#c62828",
                fontSize: "0.9rem",
                fontWeight: "bold",
                marginBottom: "10px",
              }}
            >
              {loginError}
            </p>
          )}
          <button
            type="submit"
            disabled={isLoggingIn}
            style={{
              ...s.btnPrimary,
              width: "100%",
              marginTop: "10px",
              opacity: isLoggingIn ? 0.7 : 1,
            }}
          >
            {isLoggingIn ? "LOGGING IN..." : "LOGIN TO DASHBOARD"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={s.layout}>
      <SakuraFalling />

      {/* --- SIDEBAR --- */}
      <div style={s.sidebar}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div
            style={{
              fontSize: "4rem",
              marginBottom: "10px",
              textShadow: "0 4px 10px rgba(0,0,0,0.2)",
            }}
          >
            🌸
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: "1.2rem",
              letterSpacing: "2px",
              fontWeight: 900,
            }}
          >
            SAKURA DASH
          </h2>
        </div>

        <div style={{ flex: 1 }}>
          <button
            type="button"
            onClick={() => setActiveTab("blog")}
            style={{
              ...s.navBtn,
              background: activeTab === "blog" ? "white" : "transparent",
              color: activeTab === "blog" ? "#ff69b4" : "white",
            }}
          >
            📝 Blog & Projects
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("content")}
            style={{
              ...s.navBtn,
              background: activeTab === "content" ? "white" : "transparent",
              color: activeTab === "content" ? "#ff69b4" : "white",
            }}
          >
            🎨 Web Sections
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("guestbook")}
            style={{
              ...s.navBtn,
              background: activeTab === "guestbook" ? "white" : "transparent",
              color: activeTab === "guestbook" ? "#ff69b4" : "white",
            }}
          >
            🎋 Guestbook
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            style={{
              ...s.navBtn,
              background: activeTab === "analytics" ? "white" : "transparent",
              color: activeTab === "analytics" ? "#ff69b4" : "white",
            }}
          >
            📊 Analytics
          </button>
        </div>

        <button
          type="button"
          onClick={() => signOut()}
          style={{
            ...s.navBtn,
            background: "rgba(255,255,255,0.2)",
            color: "white",
            textAlign: "center",
          }}
        >
          LOGOUT
        </button>
      </div>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="main-scroll-area" style={s.mainContent}>
        {/* --- BLOG TAB --- */}
        {activeTab === "blog" && (
          <div>
            <div style={{ ...s.card, borderTop: "4px solid #ff69b4" }}>
              <h2 style={s.title}>
                {editingPost ? "✎ EDIT POST" : "✨ NEW POST"}
              </h2>
              <p style={{ color: "#8d6e63", marginBottom: "30px" }}>
                Manage your portfolio projects and blog posts using Markdown.
              </p>

              {blogMsg && (
                <div
                  style={{
                    padding: "12px 18px",
                    borderRadius: "12px",
                    marginBottom: "20px",
                    fontWeight: "bold",
                    background: blogMsg.isError ? "#ffebee" : "#f0fdf4",
                    color: blogMsg.isError ? "#c62828" : "#2e7d32",
                    border: `1px solid ${blogMsg.isError ? "#ef9a9a" : "#bbf7d0"}`,
                  }}
                >
                  {blogMsg.text}
                </div>
              )}

              {/* Key forces uncontrolled title inputs to reset cleanly when switching or canceling edits */}
              <form
                key={editingPost ? `edit-${editingPost.id}` : `new-${formResetKey}`}
                action={handleBlogSubmit}
              >
                {editingPost && (
                  <input type="hidden" name="id" value={editingPost.id} />
                )}

                <div style={s.grid3}>
                  <div>
                    <label style={s.label}>TITLE (VI)</label>
                    <input
                      name="titleVi"
                      defaultValue={editingPost?.titleVi ?? ""}
                      required
                      maxLength={300}
                      style={s.input}
                    />
                  </div>
                  <div>
                    <label style={s.label}>TITLE (EN)</label>
                    <input
                      name="titleEn"
                      defaultValue={editingPost?.titleEn ?? ""}
                      required
                      maxLength={300}
                      style={s.input}
                    />
                  </div>
                  <div>
                    <label style={s.label}>TITLE (JP)</label>
                    <input
                      name="titleJp"
                      defaultValue={editingPost?.titleJp ?? ""}
                      required
                      maxLength={300}
                      style={s.input}
                    />
                  </div>
                </div>

                <label style={s.label}>TAG</label>
                <select
                  name="tag"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  style={{ ...s.input, marginBottom: "25px", padding: "15px" }}
                >
                  <option value="my_confessions">My Confessions</option>
                  <option value="uni_projects">University Projects</option>
                  <option value="personal_projects">Personal Projects</option>
                  <option value="achievements">Achievements</option>
                  <option value="it_events">IT Events</option>
                  <option value="other_events">Other Events</option>
                  <option value="lang_certs">Language Certs</option>
                  <option value="tech_certs">Tech Certs</option>
                  <option value="other_certs">Other Certs</option>
                </select>

                <div style={{ marginBottom: "25px" }} data-color-mode="light">
                  <label style={s.label}>CONTENT (VI) - Markdown</label>
                  <MDEditor
                    value={blogContentVi}
                    onChange={(val) => setBlogContentVi(val || "")}
                    height={300}
                  />
                </div>
                <div style={{ marginBottom: "25px" }} data-color-mode="light">
                  <label style={s.label}>CONTENT (EN) - Markdown</label>
                  <MDEditor
                    value={blogContentEn}
                    onChange={(val) => setBlogContentEn(val || "")}
                    height={300}
                  />
                </div>
                <div style={{ marginBottom: "25px" }} data-color-mode="light">
                  <label style={s.label}>CONTENT (JP) - Markdown</label>
                  <MDEditor
                    value={blogContentJp}
                    onChange={(val) => setBlogContentJp(val || "")}
                    height={300}
                  />
                </div>

                <div style={s.itemBox}>
                  <label style={s.label}>IMAGES (https:// URLs)</label>
                  {images.map((l, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        gap: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <input
                        value={l}
                        onChange={(e) => updateLinkField(i, e.target.value)}
                        style={{ ...s.input, marginBottom: 0 }}
                        placeholder="https://i.imgur.com/..."
                      />
                      <button
                        type="button"
                        onClick={() => removeLinkField(i)}
                        style={s.btnDelete}
                      >
                        X
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addLinkField}
                    style={{
                      fontSize: "0.9rem",
                      color: "#d81b60",
                      border: "none",
                      background: "none",
                      cursor: "pointer",
                      fontWeight: "bold",
                    }}
                  >
                    + Add Image Link
                  </button>
                </div>

                <div
                  style={{ display: "flex", gap: "15px", marginTop: "20px" }}
                >
                  <button
                    type="submit"
                    disabled={isBlogSaving}
                    style={{
                      ...s.btnPrimary,
                      flex: 1,
                      fontSize: "1.1rem",
                      opacity: isBlogSaving ? 0.7 : 1,
                    }}
                  >
                    {isBlogSaving
                      ? "SAVING..."
                      : editingPost
                        ? "UPDATE POST"
                        : "PUBLISH POST"}
                  </button>
                  {editingPost && (
                    <button
                      type="button"
                      onClick={resetBlogForm}
                      style={{ ...s.btnSecondary, flex: 1 }}
                    >
                      CANCEL EDIT
                    </button>
                  )}
                </div>
              </form>
            </div>

            <h2 style={{ ...s.title, marginBottom: "20px" }}>
              🗂️ ALL POSTS ({posts.length})
            </h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "15px" }}
            >
              {posts.map((post) => (
                <div
                  key={post.id}
                  style={{
                    background: "white",
                    padding: "25px",
                    borderRadius: "15px",
                    border: "1px solid #ffe4e1",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.02)",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: "0 0 8px 0",
                        color: "#5d4037",
                        fontSize: "1.2rem",
                      }}
                    >
                      {post.titleVi} <span style={{ color: "#ccc" }}>|</span>{" "}
                      {post.titleEn}
                    </h3>
                    <span
                      style={{
                        fontSize: "0.85rem",
                        background: "#fff0f5",
                        padding: "5px 12px",
                        borderRadius: "10px",
                        color: "#ff69b4",
                        fontWeight: "bold",
                      }}
                    >
                      {post.tag || "general"}
                    </span>
                    <span
                      style={{
                        fontSize: "0.85rem",
                        color: "#aaa",
                        marginLeft: "10px",
                      }}
                    >
                      {formatDateStable(post.createdAt, "vi")}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => startEdit(post)}
                      style={s.btnSecondary}
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      style={{
                        ...s.btnDelete,
                        background: "#fff",
                        border: "2px solid #ff4d4f",
                        color: "#ff4d4f",
                        padding: "10px 20px",
                        borderRadius: "30px",
                      }}
                    >
                      DEL
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- CONTENT TAB --- */}
        {activeTab === "content" && (
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <div style={{ ...s.card, borderTop: "4px solid #ff69b4" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "25px",
                }}
              >
                <h2 style={s.title}>🎨 EDIT SECTIONS</h2>
                {msg && (
                  <span
                    style={{
                      color: "#d81b60",
                      fontWeight: "bold",
                      background: "#fff0f5",
                      padding: "8px 15px",
                      borderRadius: "20px",
                    }}
                  >
                    {msg}
                  </span>
                )}
              </div>

              <form action={handleSectionSubmit}>
                <div style={{ marginBottom: "30px" }}>
                  <label style={s.label}>SELECT SECTION</label>
                  <select
                    name="sectionKey"
                    value={sectionKey}
                    onChange={(e) => setSectionKey(e.target.value)}
                    style={{
                      ...s.input,
                      fontSize: "1.1rem",
                      padding: "15px",
                    }}
                  >
                    <option value="global_config">
                      ★ GLOBAL CONFIG (Resume, Status)
                    </option>
                    <option value="ai_config">
                      ★ AI BRAIN CONFIG (Dual Core)
                    </option>
                    <option value="hero">★ HERO SECTION (Main Info)</option>
                    <option value="about">01. ABOUT ME (Text)</option>
                    <option value="profile">02. PROFILE (Boxes)</option>
                    <option value="career">04. CAREER GOALS (Text)</option>
                    <option value="skills">06. SKILLS (Boxes)</option>
                    <option value="experience">07. EXPERIENCE (CV Style)</option>
                    <option value="contact">11. CONTACT (Boxes)</option>
                    <option value="faq_data">12. FAQ (Q&A)</option>
                  </select>
                </div>

                {isHeroSection ? (
                  <div style={s.grid3}>
                    <HeroEditor
                      lang="en"
                      data={heroEn}
                      onUpdate={(f, v) => updateHero("en", f, v)}
                    />
                    <HeroEditor
                      lang="vi"
                      data={heroVi}
                      onUpdate={(f, v) => updateHero("vi", f, v)}
                    />
                    <HeroEditor
                      lang="jp"
                      data={heroJp}
                      onUpdate={(f, v) => updateHero("jp", f, v)}
                    />
                  </div>
                ) : isConfigSection ? (
                  <div style={s.card}>
                    <h3 style={s.subTitle}>GLOBAL CONFIG</h3>
                    <div>
                      <label style={s.label}>Resume URL (https://...)</label>
                      <input
                        value={config.resumeUrl || ""}
                        onChange={(e) =>
                          setConfig({ ...config, resumeUrl: e.target.value })
                        }
                        placeholder="https://..."
                        style={s.input}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        marginTop: "15px",
                      }}
                    >
                      <label style={{ ...s.label, marginBottom: 0 }}>
                        Open For Work?
                      </label>
                      <input
                        type="checkbox"
                        checked={!!config.isOpenForWork}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            isOpenForWork: e.target.checked,
                          })
                        }
                        style={{
                          width: "20px",
                          height: "20px",
                          accentColor: "#ff69b4",
                        }}
                      />
                    </div>
                  </div>
                ) : isAiConfigSection ? (
                  <AiConfigEditor data={aiConfig} onUpdate={updateAiConfig} />
                ) : isExpSection ? (
                  <div style={s.grid3}>
                    <ExpEditor lang="en" data={expEn} onUpdate={setExpEn} />
                    <ExpEditor lang="vi" data={expVi} onUpdate={setExpVi} />
                    <ExpEditor lang="jp" data={expJp} onUpdate={setExpJp} />
                  </div>
                ) : isBoxSection ? (
                  <div style={s.grid3}>
                    <BoxEditor
                      lang="en"
                      data={boxesEn}
                      onUpdate={setBoxesEn}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                    <BoxEditor
                      lang="vi"
                      data={boxesVi}
                      onUpdate={setBoxesVi}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                    <BoxEditor
                      lang="jp"
                      data={boxesJp}
                      onUpdate={setBoxesJp}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                  </div>
                ) : isFaqSection ? (
                  <div style={s.grid3}>
                    <FaqEditor lang="en" data={faqEn} onUpdate={setFaqEn} />
                    <FaqEditor lang="vi" data={faqVi} onUpdate={setFaqVi} />
                    <FaqEditor lang="jp" data={faqJp} onUpdate={setFaqJp} />
                  </div>
                ) : (
                  <div style={s.grid3}>
                    <div style={s.card}>
                      <label style={s.label}>ENGLISH</label>
                      <textarea
                        name="contentEn"
                        value={secEn}
                        onChange={(e) => setSecEn(e.target.value)}
                        style={{ ...s.input, height: "300px" }}
                      />
                    </div>
                    <div style={s.card}>
                      <label style={s.label}>VIETNAMESE</label>
                      <textarea
                        name="contentVi"
                        value={secVi}
                        onChange={(e) => setSecVi(e.target.value)}
                        style={{ ...s.input, height: "300px" }}
                      />
                    </div>
                    <div style={s.card}>
                      <label style={s.label}>JAPANESE</label>
                      <textarea
                        name="contentJp"
                        value={secJp}
                        onChange={(e) => setSecJp(e.target.value)}
                        style={{ ...s.input, height: "300px" }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    ...s.btnPrimary,
                    width: "100%",
                    fontSize: "1.2rem",
                    marginTop: "30px",
                    padding: "15px",
                  }}
                >
                  {isSaving ? "SAVING..." : "SAVE CHANGES"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* --- GUESTBOOK MODERATION TAB --- */}
        {activeTab === "guestbook" && (
          <div>
            <h2 style={{ ...s.title, marginBottom: "25px" }}>
              🎋 GUESTBOOK MODERATION ({guestbookEntries.length})
            </h2>
            <div style={{ ...s.card, borderTop: "4px solid #ff69b4" }}>
              {guestbookEntries.length === 0 ? (
                <p
                  style={{
                    textAlign: "center",
                    color: "#aaa",
                    fontStyle: "italic",
                  }}
                >
                  Chưa có lời nhắn nào 🍃
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {guestbookEntries.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "15px",
                        padding: "16px",
                        borderRadius: "12px",
                        background: "#fffafc",
                        border: "1px solid #ffe4e1",
                      }}
                    >
                      <div style={{ display: "flex", gap: "12px", flex: 1 }}>
                        <span style={{ fontSize: "1.8rem" }}>{entry.icon}</span>
                        <div>
                          <div
                            style={{ fontWeight: "bold", color: "#5d4037" }}
                          >
                            {entry.name}{" "}
                            <span
                              style={{
                                fontSize: "0.75rem",
                                color: "#999",
                                fontWeight: "normal",
                              }}
                            >
                              (Hàng {entry.row + 1}, Cột {entry.col + 1} ·{" "}
                              {formatDateTimeStable(entry.createdAt)})
                            </span>
                          </div>
                          <div
                            style={{
                              color: "#795548",
                              marginTop: "4px",
                              wordBreak: "break-word",
                            }}
                          >
                            {entry.message}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteGuestbook(entry.id)}
                        style={{
                          ...s.btnDelete,
                          border: "1px solid #ff4d4f",
                          color: "#ff4d4f",
                          background: "white",
                        }}
                      >
                        DELETE
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- ANALYTICS TAB --- */}
        {activeTab === "analytics" && (
          <div>
            <h2 style={{ ...s.title, marginBottom: "30px" }}>
              📊 ANALYTICS DASHBOARD
            </h2>

            <div style={{ display: "flex", gap: "30px", marginBottom: "40px" }}>
              <div
                style={{
                  ...s.card,
                  flex: 1,
                  textAlign: "center",
                  borderTop: "4px solid #ff69b4",
                  padding: "40px",
                }}
              >
                <div style={{ fontSize: "3rem" }}>👀</div>
                <h3 style={{ color: "#8d6e63", margin: "10px 0" }}>
                  Total Visits
                </h3>
                <div
                  style={{
                    fontSize: "3.5rem",
                    fontWeight: 900,
                    color: "#d81b60",
                  }}
                >
                  {totalVisits}
                </div>
              </div>

              <div
                style={{ ...s.card, flex: 2, borderTop: "4px solid #ff69b4" }}
              >
                <h3 style={{ ...s.subTitle, border: "none", padding: 0 }}>
                  🌐 Language Distribution
                </h3>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-around",
                    alignItems: "center",
                    height: "100px",
                  }}
                >
                  {["vi", "en", "jp"].map((l) => (
                    <div key={l} style={{ textAlign: "center" }}>
                      <div
                        style={{
                          fontSize: "2rem",
                          fontWeight: "bold",
                          color: "#ff69b4",
                        }}
                      >
                        {langCount[l] || 0}
                      </div>
                      <div
                        style={{
                          color: "#8d6e63",
                          textTransform: "uppercase",
                          fontWeight: "bold",
                        }}
                      >
                        {l}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ ...s.card, borderTop: "4px solid #ff69b4" }}>
              <h3 style={{ ...s.subTitle, border: "none", padding: 0 }}>
                💬 Recent AI Chat Logs (Latest 100)
              </h3>
              <div
                style={{
                  background: "#f9f9f9",
                  borderRadius: "15px",
                  padding: "20px",
                  maxHeight: "500px",
                  overflowY: "auto",
                }}
              >
                {chatLogs.length === 0 ? (
                  <p
                    style={{
                      textAlign: "center",
                      color: "#aaa",
                      fontStyle: "italic",
                    }}
                  >
                    No chat logs yet 🍃
                  </p>
                ) : (
                  chatLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        marginBottom: "20px",
                        paddingBottom: "20px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "10px",
                        }}
                      >
                        <span
                          style={{
                            background:
                              log.mode === "hacker" ? "#111" : "#ffe4e1",
                            color:
                              log.mode === "hacker" ? "#0f0" : "#ff69b4",
                            padding: "3px 10px",
                            borderRadius: "15px",
                            fontSize: "0.8rem",
                            fontWeight: "bold",
                            textTransform: "uppercase",
                          }}
                        >
                          {log.mode}
                        </span>
                        <span style={{ fontSize: "0.85rem", color: "#aaa" }}>
                          {formatDateTimeStable(log.createdAt)}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          marginBottom: "10px",
                        }}
                      >
                        <span style={{ fontSize: "1.2rem" }}>👤</span>
                        <div
                          style={{
                            background: "white",
                            padding: "10px 15px",
                            borderRadius: "0 15px 15px 15px",
                            border: "1px solid #ddd",
                            flex: 1,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                          }}
                        >
                          <strong
                            style={{
                              display: "block",
                              fontSize: "0.8rem",
                              color: "#888",
                              marginBottom: "5px",
                            }}
                          >
                            User:
                          </strong>
                          {log.message}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          justifyContent: "flex-end",
                        }}
                      >
                        <div
                          style={{
                            background:
                              log.mode === "hacker" ? "#000" : "#fff0f5",
                            color:
                              log.mode === "hacker" ? "#0f0" : "#d81b60",
                            padding: "10px 15px",
                            borderRadius: "15px 0 15px 15px",
                            border:
                              log.mode === "hacker"
                                ? "1px solid #0f0"
                                : "1px solid #ffc1e3",
                            flex: 1,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                          }}
                        >
                          <strong
                            style={{
                              display: "block",
                              fontSize: "0.8rem",
                              color:
                                log.mode === "hacker" ? "#0a0" : "#ff69b4",
                              marginBottom: "5px",
                            }}
                          >
                            AI Reply:
                          </strong>
                          {log.response}
                        </div>
                        <span style={{ fontSize: "1.2rem" }}>🤖</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
