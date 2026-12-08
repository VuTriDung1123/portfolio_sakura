import type { Metadata } from "next";
import AdminSessionProvider from "@/components/AdminSessionProvider";

export const metadata: Metadata = {
  title: "Admin Dashboard - Sakura Portfolio",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminSessionProvider>{children}</AdminSessionProvider>;
}
