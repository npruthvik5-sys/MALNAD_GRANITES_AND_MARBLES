import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// Pages
import Home from "@/pages/home";
import Products from "@/pages/products";
import ProductDetail from "@/pages/product-detail";
import AdminLogin from "@/pages/admin/login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminProducts from "@/pages/admin/products";
import AdminProductForm from "@/pages/admin/product-form";
import AdminCategories from "@/pages/admin/categories";
import NotFound from "@/pages/not-found";

// Layouts
import AppLayout from "@/components/layout/AppLayout";
import AdminLayout from "@/components/layout/AdminLayout";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    const scrollToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    scrollToTop();

    const frameId = window.requestAnimationFrame(() => {
      scrollToTop();
      window.requestAnimationFrame(scrollToTop);
    });
    const timeoutIds = [
      window.setTimeout(scrollToTop, 50),
      window.setTimeout(scrollToTop, 150),
      window.setTimeout(scrollToTop, 500),
    ];

    window.addEventListener("popstate", scrollToTop);
    window.addEventListener("hashchange", scrollToTop);
    window.addEventListener("load", scrollToTop);
    window.addEventListener("pageshow", scrollToTop);

    return () => {
      window.cancelAnimationFrame(frameId);
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
      window.removeEventListener("popstate", scrollToTop);
      window.removeEventListener("hashchange", scrollToTop);
      window.removeEventListener("load", scrollToTop);
      window.removeEventListener("pageshow", scrollToTop);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, [location]);

  return null;
}

function AppRoutes() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/">
        <AppLayout>
          <Home />
        </AppLayout>
      </Route>
      <Route path="/products">
        <AppLayout>
          <Products />
        </AppLayout>
      </Route>
      <Route path="/products/:id">
        {params => (
          <AppLayout>
            <ProductDetail id={params.id} />
          </AppLayout>
        )}
      </Route>

      {/* Admin Login */}
      <Route path="/admin/login">
        <AdminLogin />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <AdminLayout>
          <AdminDashboard />
        </AdminLayout>
      </Route>
      <Route path="/admin/products">
        <AdminLayout>
          <AdminProducts />
        </AdminLayout>
      </Route>
      <Route path="/admin/products/new">
        <AdminLayout>
          <AdminProductForm />
        </AdminLayout>
      </Route>
      <Route path="/admin/products/:id/edit">
        {params => (
          <AdminLayout>
            <AdminProductForm id={params.id} />
          </AdminLayout>
        )}
      </Route>
      <Route path="/admin/categories">
        <AdminLayout>
          <AdminCategories />
        </AdminLayout>
      </Route>

      {/* 404 */}
      <Route>
        <AppLayout>
          <NotFound />
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <ScrollToTop />
          <AppRoutes />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
