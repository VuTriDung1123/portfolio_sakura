import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getFormString,
  isSingleValidEmail,
  matchesAttachmentMagicBytes,
  stripCrlf,
  validateAttachmentFile,
} from "@/lib/security";

const CONTACT_RATE_LIMIT = { windowMs: 15 * 60 * 1000, maxRequests: 5 };
const MAX_REQUEST_BYTES = 6 * 1024 * 1024; // 6 MB cap for multipart overhead + 4 MB file
const MAX_SUBJECT_LEN = 200;
const MAX_MESSAGE_LEN = 5000;

export async function POST(req: Request) {
  let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

  try {
    const ip = getClientIp(req.headers);
    const rate = checkRateLimit(`contact:${ip}`, CONTACT_RATE_LIMIT);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${rate.retryAfterSeconds} giây.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
        return NextResponse.json(
          { error: "Dữ liệu gửi lên quá lớn (file tối đa 4MB)." },
          { status: 413 },
        );
      }
    }

    const formData = await req.formData();
    const rawEmail = getFormString(formData, "email", 254);
    const rawSubject = getFormString(formData, "subject", MAX_SUBJECT_LEN);
    const rawMessage = getFormString(formData, "message", MAX_MESSAGE_LEN);
    const recaptchaToken = getFormString(formData, "recaptchaToken", 4096);
    const fileEntry = formData.get("file");

    if (!rawEmail || !rawSubject || !rawMessage) {
      return NextResponse.json(
        { error: "Thiếu thông tin bắt buộc hoặc nội dung vượt quá giới hạn." },
        { status: 400 },
      );
    }

    const email = rawEmail.trim();
    const subject = stripCrlf(rawSubject);
    const message = rawMessage.replace(/\0/g, "").trim();

    if (!isSingleValidEmail(email)) {
      return NextResponse.json(
        { error: "Địa chỉ email không hợp lệ." },
        { status: 400 },
      );
    }

    if (!subject || !message) {
      return NextResponse.json(
        { error: "Tiêu đề và nội dung không được để trống." },
        { status: 400 },
      );
    }

    if (!recaptchaToken || !recaptchaToken.trim()) {
      return NextResponse.json(
        { error: "Vui lòng xác thực bạn không phải là Robot." },
        { status: 400 },
      );
    }

    const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY?.trim();
    if (!recaptchaSecret) {
      console.error("[CONTACT] Missing RECAPTCHA_SECRET_KEY in environment.");
      return NextResponse.json(
        { error: "Lỗi cấu hình Server." },
        { status: 500 },
      );
    }

    // 1. Verify reCAPTCHA using URLSearchParams to prevent parameter injection
    const verifyParams = new URLSearchParams({
      secret: recaptchaSecret,
      response: recaptchaToken.trim(),
    });
    if (ip !== "unknown") {
      verifyParams.set("remoteip", ip);
    }

    const verifyRes = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyParams.toString(),
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: "Không thể kết nối dịch vụ xác thực CAPTCHA." },
        { status: 502 },
      );
    }

    const verifyData = (await verifyRes.json()) as {
      success?: boolean;
      hostname?: string;
    };

    if (!verifyData.success) {
      return NextResponse.json(
        { error: "Xác thực CAPTCHA thất bại. Vui lòng thử lại." },
        { status: 400 },
      );
    }

    // Verify token hostname matches request host in production (prevents cross-domain reuse)
    if (process.env.NODE_ENV === "production" && verifyData.hostname) {
      const reqHost = (req.headers.get("host") || "").split(":")[0]?.toLowerCase();
      if (
        reqHost &&
        reqHost !== "localhost" &&
        reqHost !== "127.0.0.1" &&
        verifyData.hostname.toLowerCase() !== reqHost
      ) {
        console.warn(
          `[CONTACT] reCAPTCHA hostname mismatch: got "${verifyData.hostname}", expected "${reqHost}"`,
        );
        return NextResponse.json(
          { error: "Xác thực CAPTCHA không hợp lệ cho tên miền này." },
          { status: 400 },
        );
      }
    }

    const emailUser = process.env.EMAIL_USER?.trim();
    const emailPass = process.env.EMAIL_PASS?.trim();
    if (!emailUser || !emailPass) {
      console.error("[CONTACT] Missing EMAIL_USER or EMAIL_PASS in environment.");
      return NextResponse.json(
        { error: "Lỗi cấu hình Server." },
        { status: 500 },
      );
    }

    // 2. Validate attachment server-side (size, extension, MIME, magic bytes, filename)
    const attachments: { filename: string; content: Buffer }[] = [];
    if (fileEntry instanceof File && fileEntry.size > 0 && fileEntry.name !== "undefined") {
      const check = validateAttachmentFile(fileEntry);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      const buffer = Buffer.from(await fileEntry.arrayBuffer());
      if (!matchesAttachmentMagicBytes(check.ext, buffer)) {
        return NextResponse.json(
          { error: "Nội dung file không khớp với định dạng khai báo." },
          { status: 400 },
        );
      }
      attachments.push({
        filename: check.filename,
        content: buffer,
      });
    }

    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    // 3. Send admin notification FIRST so auto-reply failure does not cause HTTP 500 & duplicate retries
    await transporter.sendMail({
      from: `"Portfolio Contact" <${emailUser}>`,
      replyTo: email,
      to: emailUser,
      subject: `[SAKURA PORTFOLIO] ${subject}`,
      text: `Bạn nhận được một câu hỏi mới từ Portfolio!\n\nNgười gửi: ${email}\nTiêu đề: ${subject}\n\nNội dung:\n${message}`,
      attachments,
    });

    // 4. Send generic auto-reply WITHOUT echoing untrusted message text (prevents phishing/spam relay)
    let autoReplySent = true;
    try {
      await transporter.sendMail({
        from: `"Vũ Trí Dũng (Sakura Assistant)" <${emailUser}>`,
        to: email,
        subject: "[Auto-Reply] Cảm ơn bạn đã liên hệ! 🌸",
        text:
          "Xin chào,\n\n" +
          "Cảm ơn bạn đã ghé thăm trang Portfolio của Vũ Trí Dũng và gửi tin nhắn.\n" +
          "Hệ thống đã ghi nhận yêu cầu của bạn và mình sẽ phản hồi trong thời gian sớm nhất.\n\n" +
          "Nếu bạn không phải người gửi yêu cầu này, vui lòng bỏ qua email này.\n\n" +
          "Trân trọng,\nVũ Trí Dũng.",
      });
    } catch (autoReplyErr) {
      autoReplySent = false;
      console.warn(
        "[CONTACT] Auto-reply failed (admin email already delivered):",
        autoReplyErr instanceof Error ? autoReplyErr.message : autoReplyErr,
      );
    }

    return NextResponse.json({ success: true, autoReplySent });
  } catch (error) {
    console.error(
      "[CONTACT] Error sending email:",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { error: "Không thể gửi thư. Vui lòng thử lại sau." },
      { status: 500 },
    );
  } finally {
    transporter?.close();
  }
}
