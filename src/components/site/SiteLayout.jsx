import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import AdminBar from "@/components/admin/AdminBar";
import MobileTabBar from "@/components/site/MobileTabBar";
import GoldyChat from "@/components/goldy/GoldyChat";
import useStatLabels from "@/hooks/useStatLabels";

export default function SiteLayout() {
  const { pathname, hash } = useLocation();
  useStatLabels();

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 sm:pb-0">
      <AdminBar />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <GoldyChat />
      <MobileTabBar />
    </div>
  );
}