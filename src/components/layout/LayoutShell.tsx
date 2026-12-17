"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ChatWidget from "@/components/chat/ChatWidget";

interface LayoutShellProps {
  children: React.ReactNode;
}

export default function LayoutShell({ children }: LayoutShellProps) {
  const pathname = usePathname();
  const isStartingPage = pathname === "/";
  const isAdmin = pathname.startsWith("/admin");

  // Starting page ('/') manages its own layout, but still exposes the assistant.
  if (isStartingPage) {
    return (
      <>
        {children}
        <ChatWidget />
      </>
    );
  }

  // Admin pages ('/admin/*') manage their own layouts.
  if (isAdmin) {
    return <>{children}</>;
  }

  // Standard user portal pages render top Navbar and bottom Footer
  return (
    <>
      <Navbar />
      <main className="flex-grow">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  );
}
