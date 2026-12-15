import React, { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useGetAdminMe, useAdminLogout } from "@workspace/api-client-react";
import { Loader2, LayoutDashboard, Package, Grid, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [, setLocation] = useLocation();
  
  const { data: admin, isLoading, isError } = useGetAdminMe();
  const logoutMutation = useAdminLogout();

  useEffect(() => {
    if (isError) {
      setLocation("/admin/login");
    }
  }, [isError, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!admin) {
    return null; // Will redirect in useEffect
  }

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => setLocation("/admin/login"),
    });
  };

  const NavLinks = () => (
    <>
      <Link href="/admin" className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted/50 hover:text-foreground text-muted-foreground transition-colors">
        <LayoutDashboard className="h-4 w-4" />
        Dashboard
      </Link>
      <Link href="/admin/products" className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted/50 hover:text-foreground text-muted-foreground transition-colors">
        <Package className="h-4 w-4" />
        Products
      </Link>
      <Link href="/admin/categories" className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted/50 hover:text-foreground text-muted-foreground transition-colors">
        <Grid className="h-4 w-4" />
        Categories
      </Link>
    </>
  );

  return (
    <div className="min-h-[100dvh] flex bg-muted/10">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card h-screen sticky top-0">
        <div className="p-6">
          <h2 className="text-xl font-serif font-bold text-foreground tracking-tight">Malnad Admin</h2>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          <NavLinks />
        </nav>
        <div className="p-4 border-t">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-foreground" 
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar & Header */}
      <div className="flex-1 flex flex-col min-h-[100dvh]">
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card sticky top-0 z-50">
          <h2 className="text-lg font-serif font-bold tracking-tight">Malnad Admin</h2>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="p-6">
                <h2 className="text-xl font-serif font-bold text-foreground tracking-tight">Malnad Admin</h2>
              </div>
              <nav className="px-4 space-y-1 flex-1">
                <NavLinks />
              </nav>
              <div className="absolute bottom-4 left-4 right-4">
                <Button 
                  variant="ghost" 
                  className="w-full justify-start text-muted-foreground hover:text-foreground" 
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
