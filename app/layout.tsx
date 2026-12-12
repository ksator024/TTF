import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "@/design/fonts";

export const metadata: Metadata = {
  title: "Meant",
  description: "Say what you mean. It arrives how they need it.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`h-full antialiased ${fontVariables}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
