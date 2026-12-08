"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import ReCAPTCHA from "react-google-recaptcha";

import SakuraFalling from "@/components/SakuraFalling";
import SakuraCursorTrail from "@/components/SakuraCursorTrail";
import { Lang } from "@/lib/data";
import { isValidLang, MAX_ATTACHMENT_BYTES } from "@/lib/security";

export type FaqItem = { q: string; a: string };

const ACCEPT_FILES =
  ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.csv,.doc,.docx";

const COPY: Record<
  Lang,
  {
    homeBtn: string;
    subtitle: string;
    emptyFaq: string;
    formTitle: string;
    formDesc: string;
    emailLbl: string;
    subjectLbl: string;
    subjectPh: string;
    msgLbl: string;
    msgPh: string;
    fileLbl: string;
    fileHint: string;
    captchaRequired: string;
    captchaMissingKey: string;
    sending: string;
    fileTooBig: string;
    sentOk: string;
    sentFallbackErr: string;
    netErr: string;
    submitBtn: string;
    submittingBtn: string;
  }
> = {
  vi: {
    homeBtn: "🌸 TRANG CHỦ",
    subtitle: "Giải đáp các thắc mắc thường gặp về công việc và kỹ năng.",
    emptyFaq: "🍃 Chưa có dữ liệu cho ngôn ngữ này.",
    formTitle: "✿ ĐẶT CÂU HỎI CHO TÔI ✿",
    formDesc:
      "Bạn không tìm thấy câu trả lời? Hãy gửi email trực tiếp cho tôi nhé! ✨",
    emailLbl: "Email của bạn:",
    subjectLbl: "Tiêu đề:",
    subjectPh: "Vấn đề bạn cần hỏi...",
    msgLbl: "Nội dung câu hỏi:",
    msgPh: "Nhập câu hỏi chi tiết của bạn tại đây...",
    fileLbl: "Đính kèm file (Tùy chọn, tối đa 4MB):",
    fileHint: "Hỗ trợ: PDF, PNG, JPG, WEBP, GIF, TXT, MD, CSV, DOC, DOCX",
    captchaRequired: 'Vui lòng tick vào ô "I am not a robot" 🌸',
    captchaMissingKey: "Hệ thống chưa cấu hình reCAPTCHA site key.",
    sending: "Đang gửi bức thư của bạn đi... 🌸",
    fileTooBig: "File đính kèm quá lớn (Tối đa 4MB) 🍃",
    sentOk: "Đã gửi thư thành công! Cảm ơn bạn đã liên hệ. 🌸",
    sentFallbackErr: "Có lỗi xảy ra khi gửi thư. 🍃",
    netErr: "Lỗi kết nối mạng. Vui lòng thử lại sau 🍃",
    submitBtn: "GỬI CÂU HỎI ➤",
    submittingBtn: "🌸 Đang gửi đi...",
  },
  en: {
    homeBtn: "🌸 HOME",
    subtitle: "Answers to frequently asked questions about my work and skills.",
    emptyFaq: "🍃 No FAQ entries for this language yet.",
    formTitle: "✿ ASK ME A QUESTION ✿",
    formDesc:
      "Didn't find your answer? Send me an email directly! ✨",
    emailLbl: "Your email:",
    subjectLbl: "Subject:",
    subjectPh: "What would you like to ask?",
    msgLbl: "Message:",
    msgPh: "Write your detailed question here...",
    fileLbl: "Attachment (Optional, max 4MB):",
    fileHint: "Allowed: PDF, PNG, JPG, WEBP, GIF, TXT, MD, CSV, DOC, DOCX",
    captchaRequired: 'Please complete the "I am not a robot" check 🌸',
    captchaMissingKey: "reCAPTCHA site key is not configured.",
    sending: "Sending your message... 🌸",
    fileTooBig: "Attachment is too large (max 4MB) 🍃",
    sentOk: "Message sent successfully! Thank you for reaching out. 🌸",
    sentFallbackErr: "Failed to send message. 🍃",
    netErr: "Network error. Please try again later 🍃",
    submitBtn: "SEND QUESTION ➤",
    submittingBtn: "🌸 Sending...",
  },
  jp: {
    homeBtn: "🌸 ホーム",
    subtitle: "仕事やスキルに関するよくある質問への回答です。",
    emptyFaq: "🍃 この言語のFAQはまだありません。",
    formTitle: "✿ お問い合わせ ✿",
    formDesc:
      "知りたいことが見つかりませんか？直接メールをお送りください！✨",
    emailLbl: "メールアドレス:",
    subjectLbl: "件名:",
    subjectPh: "お問い合わせの件名...",
    msgLbl: "お問い合わせ内容:",
    msgPh: "詳しい内容をご記入ください...",
    fileLbl: "添付ファイル (任意・最大4MB):",
    fileHint: "対応形式: PDF, PNG, JPG, WEBP, GIF, TXT, MD, CSV, DOC, DOCX",
    captchaRequired: "「私はロボットではありません」にチェックしてください 🌸",
    captchaMissingKey: "reCAPTCHA サイトキーが設定されていません。",
    sending: "送信中... 🌸",
    fileTooBig: "ファイルサイズが大きすぎます (最大4MB) 🍃",
    sentOk: "送信が完了しました！ご連絡ありがとうございます。🌸",
    sentFallbackErr: "送信に失敗しました。🍃",
    netErr: "ネットワークエラーが発生しました 🍃",
    submitBtn: "送信する ➤",
    submittingBtn: "🌸 送信中...",
  },
};

export default function FaqClient({
  initialFaq,
}: {
  initialFaq: { en: FaqItem[]; vi: FaqItem[]; jp: FaqItem[] };
}) {
  const [viewLang, setViewLang] = useState<Lang>("en");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const [isSending, setIsSending] = useState(false);
  const [sendMsg, setSendMsg] = useState<{
    text: string;
    type: "success" | "error" | "";
  }>({ text: "", type: "" });
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recaptchaSiteKey =
    process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || "";

  useEffect(() => {
    const savedLang = localStorage.getItem("sakura_lang");
    if (isValidLang(savedLang) && savedLang !== "en") {
      const t = setTimeout(() => setViewLang(savedLang), 0);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, []);

  const showTimedMessage = (text: string, type: "success" | "error" | "") => {
    if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    setSendMsg({ text, type });
    if (type !== "") {
      msgTimerRef.current = setTimeout(
        () => setSendMsg({ text: "", type: "" }),
        8000,
      );
    }
  };

  const handleSelectLang = (lang: Lang) => {
    setViewLang(lang);
    setExpandedIndex(null);
    localStorage.setItem("sakura_lang", lang);
  };

  const toggleFaq = (index: number) => {
    setExpandedIndex((prev) => (prev === index ? null : index));
  };

  const ui = COPY[viewLang] || COPY.en;
  const currentList = initialFaq[viewLang] || [];

  const handleSendMail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSending) return;

    // Capture form reference BEFORE any await
    const form = e.currentTarget;

    if (!recaptchaSiteKey) {
      showTimedMessage(ui.captchaMissingKey, "error");
      return;
    }

    const token = recaptchaRef.current?.getValue();
    if (!token) {
      showTimedMessage(ui.captchaRequired, "error");
      return;
    }

    const formData = new FormData(form);
    const file = formData.get("file");
    if (file instanceof File && file.size > MAX_ATTACHMENT_BYTES) {
      showTimedMessage(ui.fileTooBig, "error");
      return;
    }

    formData.append("recaptchaToken", token);
    setIsSending(true);
    showTimedMessage(ui.sending, "");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (res.ok) {
        showTimedMessage(ui.sentOk, "success");
        form.reset();
      } else {
        showTimedMessage(payload?.error || ui.sentFallbackErr, "error");
      }
    } catch {
      showTimedMessage(ui.netErr, "error");
    } finally {
      recaptchaRef.current?.reset();
      setIsSending(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        fontFamily:
          viewLang === "jp"
            ? "var(--font-noto-serif-jp), serif"
            : viewLang === "vi"
              ? "var(--font-noto-serif), serif"
              : "var(--font-noto-sans), sans-serif",
        color: "#5d4037",
        backgroundImage: "url('/pictures/japanese_bg.jpg')",
        backgroundSize: "cover",
        backgroundAttachment: "fixed",
        paddingBottom: "50px",
      }}
    >
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: "rgba(255, 240, 245, 0.7)",
          zIndex: 0,
        }}
      />

      <SakuraFalling />
      <SakuraCursorTrail />

      <div style={{ position: "fixed", top: "20px", left: "20px", zIndex: 50 }}>
        <Link
          href="/"
          style={{
            background: "rgba(255,255,255,0.9)",
            border: "2px solid #ff69b4",
            color: "#ff69b4",
            padding: "10px 20px",
            fontWeight: "bold",
            borderRadius: "30px",
            boxShadow: "0 4px 10px rgba(255,105,180,0.3)",
            display: "block",
            textDecoration: "none",
          }}
        >
          {ui.homeBtn}
        </Link>
      </div>

      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          padding: "100px 20px",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "50px" }}>
          <h1
            style={{
              fontSize: "3rem",
              color: "#ff69b4",
              fontWeight: "800",
              textShadow: "2px 2px 0px white",
              marginBottom: "10px",
            }}
          >
            FAQ &amp; HELP
          </h1>
          <p
            style={{
              fontSize: "1.2rem",
              color: "#8d6e63",
              fontStyle: "italic",
            }}
          >
            {ui.subtitle}
          </p>
        </div>

        {/* Language selector (persisted to localStorage) */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "40px",
          }}
        >
          {(
            [
              { code: "vi", label: "🇻🇳 Tiếng Việt" },
              { code: "en", label: "🇬🇧 English" },
              { code: "jp", label: "🇯🇵 日本語" },
            ] as const
          ).map((lang) => (
            <button
              type="button"
              key={lang.code}
              onClick={() => handleSelectLang(lang.code)}
              style={{
                background: viewLang === lang.code ? "#ff69b4" : "white",
                color: viewLang === lang.code ? "white" : "#8d6e63",
                border: "1px solid #ffb7b2",
                padding: "8px 20px",
                borderRadius: "25px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "1rem",
                boxShadow:
                  viewLang === lang.code
                    ? "0 4px 15px rgba(255,105,180,0.4)"
                    : "0 2px 5px rgba(0,0,0,0.05)",
                transition: "0.3s",
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>

        {/* FAQ List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {currentList.length > 0 ? (
            currentList.map((item, index) => (
              <div
                key={index}
                style={{
                  background: "rgba(255, 255, 255, 0.85)",
                  borderRadius: "20px",
                  border: "1px solid white",
                  boxShadow: "0 5px 20px rgba(255,183,178,0.2)",
                  overflow: "hidden",
                  transition: "all 0.3s",
                }}
              >
                <button
                  type="button"
                  aria-expanded={expandedIndex === index}
                  onClick={() => toggleFaq(index)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "20px 25px",
                    background:
                      expandedIndex === index
                        ? "rgba(255, 240, 245, 0.5)"
                        : "transparent",
                    border: "none",
                    color: "#5d4037",
                    fontSize: "1.1rem",
                    fontWeight: "bold",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#ff69b4" }}>✿</span> {item.q}
                  </span>
                  <span
                    style={{
                      fontSize: "1.5rem",
                      color: "#ffb7b2",
                      fontWeight: "300",
                      transform:
                        expandedIndex === index
                          ? "rotate(45deg)"
                          : "rotate(0deg)",
                      transition: "0.3s",
                    }}
                  >
                    +
                  </span>
                </button>

                {expandedIndex === index && (
                  <div
                    style={{
                      padding: "0 25px 25px",
                      color: "#795548",
                      lineHeight: "1.8",
                      fontSize: "1rem",
                      whiteSpace: "pre-line",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "1px",
                        background: "#ffe4e1",
                        marginBottom: "15px",
                      }}
                    />
                    {item.a}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div
              style={{
                textAlign: "center",
                padding: "50px",
                background: "rgba(255,255,255,0.6)",
                borderRadius: "20px",
                color: "#8d6e63",
                fontStyle: "italic",
              }}
            >
              {ui.emptyFaq}
            </div>
          )}
        </div>

        {/* CONTACT FORM */}
        <div
          style={{
            marginTop: "60px",
            background: "rgba(255, 255, 255, 0.9)",
            borderRadius: "30px",
            padding: "40px",
            boxShadow: "0 10px 30px rgba(255,105,180,0.15)",
            border: "1px solid white",
          }}
        >
          <h2
            style={{
              textAlign: "center",
              fontSize: "2rem",
              color: "#d81b60",
              marginBottom: "10px",
              fontWeight: "bold",
            }}
          >
            {ui.formTitle}
          </h2>
          <p
            style={{
              textAlign: "center",
              color: "#8d6e63",
              marginBottom: "30px",
              fontStyle: "italic",
            }}
          >
            {ui.formDesc}
          </p>

          <form
            onSubmit={handleSendMail}
            style={{ display: "flex", flexDirection: "column", gap: "20px" }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                gap: "20px",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "#ff69b4",
                    fontWeight: "bold",
                    fontSize: "0.9rem",
                  }}
                >
                  {ui.emailLbl}
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  placeholder="your.email@domain.com"
                  style={{
                    width: "100%",
                    padding: "12px 15px",
                    borderRadius: "15px",
                    border: "1px solid #ffc1e3",
                    outline: "none",
                    background: "white",
                    color: "#5d4037",
                    fontSize: "1rem",
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "#ff69b4",
                    fontWeight: "bold",
                    fontSize: "0.9rem",
                  }}
                >
                  {ui.subjectLbl}
                </label>
                <input
                  type="text"
                  name="subject"
                  required
                  maxLength={200}
                  placeholder={ui.subjectPh}
                  style={{
                    width: "100%",
                    padding: "12px 15px",
                    borderRadius: "15px",
                    border: "1px solid #ffc1e3",
                    outline: "none",
                    background: "white",
                    color: "#5d4037",
                    fontSize: "1rem",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "8px",
                  color: "#ff69b4",
                  fontWeight: "bold",
                  fontSize: "0.9rem",
                }}
              >
                {ui.msgLbl}
              </label>
              <textarea
                name="message"
                required
                rows={5}
                maxLength={5000}
                placeholder={ui.msgPh}
                style={{
                  width: "100%",
                  padding: "15px",
                  borderRadius: "15px",
                  border: "1px solid #ffc1e3",
                  outline: "none",
                  background: "white",
                  color: "#5d4037",
                  fontSize: "1rem",
                  resize: "vertical",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "8px",
                  color: "#ff69b4",
                  fontWeight: "bold",
                  fontSize: "0.9rem",
                }}
              >
                {ui.fileLbl}
              </label>
              <input
                type="file"
                name="file"
                accept={ACCEPT_FILES}
                style={{
                  width: "100%",
                  padding: "10px",
                  background: "#fff0f5",
                  borderRadius: "10px",
                  color: "#8d6e63",
                  fontSize: "0.9rem",
                  cursor: "pointer",
                }}
              />
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#8d6e63",
                  fontSize: "0.8rem",
                }}
              >
                {ui.fileHint}
              </small>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                margin: "10px 0",
              }}
            >
              {recaptchaSiteKey ? (
                <ReCAPTCHA ref={recaptchaRef} sitekey={recaptchaSiteKey} />
              ) : (
                <p style={{ color: "#c62828", fontWeight: "bold" }}>
                  {ui.captchaMissingKey}
                </p>
              )}
            </div>

            {sendMsg.text && (
              <div
                style={{
                  padding: "15px",
                  borderRadius: "15px",
                  fontWeight: "bold",
                  textAlign: "center",
                  background: sendMsg.type === "error" ? "#ffebee" : "#f0fdf4",
                  color: sendMsg.type === "error" ? "#c62828" : "#2e7d32",
                  border: `1px solid ${sendMsg.type === "error" ? "#ef9a9a" : "#bbf7d0"}`,
                }}
              >
                {sendMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isSending || !recaptchaSiteKey}
              style={{
                marginTop: "10px",
                padding: "15px",
                borderRadius: "30px",
                fontWeight: "bold",
                fontSize: "1.1rem",
                cursor:
                  isSending || !recaptchaSiteKey ? "not-allowed" : "pointer",
                transition: "all 0.3s",
                border: "none",
                background:
                  isSending || !recaptchaSiteKey
                    ? "#ffc1e3"
                    : "linear-gradient(135deg, #ff69b4, #ff8da1)",
                color: "white",
                boxShadow:
                  isSending || !recaptchaSiteKey
                    ? "none"
                    : "0 5px 15px rgba(255,105,180,0.4)",
              }}
            >
              {isSending ? ui.submittingBtn : ui.submitBtn}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
