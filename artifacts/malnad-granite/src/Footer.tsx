import React from "react";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-secondary text-secondary-foreground border-t border-border mt-auto">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
          <div>
            <h3 className="font-serif text-xl font-bold text-primary mb-4">Malnad Granite and Marbles</h3>
            <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
              Premium granite, tiles, bathware, and sanitaryware from the heart of Karnataka. 
              Decades of expertise delivering honest prices and uncompromising quality for your home.
            </p>
          </div>
          
          <div>
            <h4 className="font-medium mb-4 text-foreground">Quick Links</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
              <li><Link href="/products" className="hover:text-primary transition-colors">All Products</Link></li>
              <li><Link href="/products?category=Granite" className="hover:text-primary transition-colors">Granite</Link></li>
              <li><Link href="/products?category=Tiles" className="hover:text-primary transition-colors">Tiles</Link></li>
              <li><Link href="/products?category=Bathware" className="hover:text-primary transition-colors">Bathware</Link></li>
              <li><Link href="/products?category=Commodes" className="hover:text-primary transition-colors">Commodes</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium mb-4 text-foreground">Contact</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Malnad Region</li>
              <li>Karnataka, India</li>
              <li className="pt-2">info@malnadgranite.com</li>
              <li>+91 98765 43210</li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-border/50 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Malnad Granite and Marbles. All rights reserved.</p>
          <div className="mt-4 md:mt-0 space-x-4">
            <Link href="/admin/login" className="hover:text-primary transition-colors">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
