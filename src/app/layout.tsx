import type { Metadata, Viewport } from "next";
import { BottomNav } from "@/components/BottomNav";
import { PwaRegister } from "@/components/PwaRegister";
import { LumenProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Lumen · Postpartum Health Tracker",
  description:
    "Mobile-first postpartum blood pressure, medication, hydration, walk, sleep, and recovery checkup tracker",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lumen",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("lumen_theme_v1");var dark=t!=="light";document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}catch(e){document.documentElement.classList.add("dark");}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased transition-colors dark:bg-amoled dark:text-slate-100">
        <LumenProvider>
          <PwaRegister />
          <main className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-5">{children}</main>
          <BottomNav />
        </LumenProvider>
      </body>
    </html>
  );
}
