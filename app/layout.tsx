import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Danish Interview Coach – practise your Danish job interview",
  description:
    "Practise a Danish job interview for the job you're applying to, with follow-up questions, and get feedback on your language.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
