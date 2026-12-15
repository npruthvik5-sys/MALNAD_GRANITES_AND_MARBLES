import React from "react";
import Navbar from "../../Navbar";
import Footer from "../../Footer";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background selection:bg-primary selection:text-primary-foreground">
      <Navbar />
      <main className="flex-1 w-full relative z-10 flex flex-col pt-16">
        {children}
      </main>
      <Footer />
    </div>
  );
}
