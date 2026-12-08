import { getGuestbookEntries } from "@/lib/actions";
import GuestbookClient from "./GuestbookClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sổ Lưu Bút Gỗ - VuTriDung",
  description: "Ema Guestbook - Nơi lưu giữ lời chúc và ước nguyện",
};

export default async function GuestbookPage() {
  const entries = await getGuestbookEntries();

  return (
    <div style={{ minHeight: "100vh", position: "relative" }}>
      <GuestbookClient initialEntries={entries} />
    </div>
  );
}
