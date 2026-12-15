import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location === path;

  const toggleMenu = () => setMobileMenuOpen(!mobileMenuOpen);
  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="font-serif text-xl font-bold text-primary flex items-center gap-2">
          Malnad Granite
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link 
            href="/" 
            className={`text-sm font-medium transition-colors hover:text-primary ${isActive("/") ? "text-primary" : "text-muted-foreground"}`}
          >
            Home
          </Link>
          <Link 
            href="/products" 
            className={`text-sm font-medium transition-colors hover:text-primary ${isActive("/products") ? "text-primary" : "text-muted-foreground"}`}
          >
            Our Products
          </Link>
          <Link href="/admin/login">
            <Button variant="outline" size="sm" className="ml-4 font-medium">
              Admin Login
            </Button>
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden p-2 text-foreground"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-background border-b border-border py-4 px-4 flex flex-col gap-4 shadow-lg animate-in slide-in-from-top-2">
          <Link 
            href="/" 
            className={`text-base font-medium p-2 rounded-md ${isActive("/") ? "bg-muted text-primary" : "text-muted-foreground"}`}
            onClick={closeMenu}
          >
            Home
          </Link>
          <Link 
            href="/products" 
            className={`text-base font-medium p-2 rounded-md ${isActive("/products") ? "bg-muted text-primary" : "text-muted-foreground"}`}
            onClick={closeMenu}
          >
            Our Products
          </Link>
          <div className="pt-2 mt-2 border-t border-border">
            <Link href="/admin/login" onClick={closeMenu}>
              <Button variant="outline" className="w-full justify-center">
                Admin Login
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
