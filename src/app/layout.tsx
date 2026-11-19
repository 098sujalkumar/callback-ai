import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "CallBackAI — AI Missed-Call & Lead Recovery for US Service Businesses",
  description:
    "Turn missed calls into booked appointments in under 5 seconds with 2-way AI SMS receptionists built for US dental clinics, HVAC, plumbing, roofing, and med-spas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
