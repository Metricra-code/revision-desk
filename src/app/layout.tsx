import type { Metadata } from "next";
import { Courier_Prime, LXGW_WenKai_TC, Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import "./globals.css";

const serif = Noto_Serif_TC({ variable: "--font-noto-serif-tc", weight: ["600", "800"], preload: false });
const sans = Noto_Sans_TC({ variable: "--font-noto-sans-tc", weight: ["400", "500", "700"], preload: false });
const hand = LXGW_WenKai_TC({ variable: "--font-wenkai", weight: ["400"], preload: false });
const courier = Courier_Prime({ variable: "--font-courier", weight: ["400", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "修改單收件匣",
  description: "把散落在 LINE 的客戶修改需求整理成可追蹤的修改單",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${serif.variable} ${sans.variable} ${hand.variable} ${courier.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
