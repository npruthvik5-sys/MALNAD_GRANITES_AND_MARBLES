import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { Search, Filter, X } from "lucide-react";
import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useDebounce } from "@/hooks/use-debounce";

export default function Products() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Parse category from URL query string if available
  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get("category") || "";
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);

  const { data: categories, isLoading: isLoadingCategories } = useListCategories();
  const { data: products, isLoading: isLoadingProducts } = useListProducts({
    search: debouncedSearch || undefined,
    category: selectedCategory || undefined,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [initialCategory, selectedCategory]);

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    // Update URL to remove query params
    window.history.replaceState({}, '', '/products');
  };

  const handleCategorySelect = (categoryName: string) => {
    const newCategory = selectedCategory === categoryName ? "" : categoryName;
    setSelectedCategory(newCategory);
    
    // Update URL
    if (newCategory) {
      window.history.replaceState({}, '', `/products?category=${encodeURIComponent(newCategory)}`);
    } else {
      window.history.replaceState({}, '', '/products');
    }
  };

  return (
    <div className="w-full bg-background min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="bg-secondary border-b border-border py-12">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">Our Collection</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Browse our extensive range of premium natural stones. From the darkest granites to the purest marbles, find the perfect material for your project.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar / Filters */}
          <aside className="w-full lg:w-64 shrink-0 space-y-8">
            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
                <Search size={18} /> Search
              </h3>
              <div className="relative">
                <Input 
                  placeholder="Search stones..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 bg-card"
                />
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                {search && (
                  <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
                <Filter size={18} /> Categories
              </h3>
              
              {isLoadingCategories ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button 
                    variant={selectedCategory === "" ? "default" : "ghost"} 
                    className="justify-start font-medium"
                    onClick={() => handleCategorySelect("")}
                  >
                    All Categories
                  </Button>
                  {categories?.map((cat) => (
                    <Button 
                      key={cat.id}
                      variant={selectedCategory === cat.name ? "default" : "ghost"} 
                      className="justify-start font-medium"
                      onClick={() => handleCategorySelect(cat.name)}
                    >
                      {cat.name}
                    </Button>
                  ))}
                </div>
              )}
            </div>
            
            {(search || selectedCategory) && (
              <Button variant="outline" className="w-full" onClick={clearFilters}>
                Clear All Filters
              </Button>
            )}
          </aside>

          {/* Product Grid */}
          <main className="flex-1">
            <div className="mb-6 flex justify-between items-center">
              <p className="text-muted-foreground">
                Showing {isLoadingProducts ? "..." : products?.length || 0} products
                {selectedCategory && <span> in <strong className="text-foreground">{selectedCategory}</strong></span>}
                {debouncedSearch && <span> matching "<strong className="text-foreground">{debouncedSearch}</strong>"</span>}
              </p>
            </div>

            {isLoadingProducts ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="flex flex-col space-y-3">
                    <Skeleton className="h-[250px] w-full rounded-lg" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : products?.length === 0 ? (
              <div className="text-center py-20 bg-secondary/50 rounded-xl border border-border border-dashed">
                <h3 className="text-xl font-serif font-semibold text-foreground mb-2">No products found</h3>
                <p className="text-muted-foreground mb-6">Try adjusting your search or filters to find what you're looking for.</p>
                <Button onClick={clearFilters}>Clear Filters</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products?.map((product) => (
                  <Link key={product.id} href={`/products/${product.id}`}>
                    <Card className="group overflow-hidden border-border bg-card hover:border-primary/50 transition-all duration-300 hover:shadow-md cursor-pointer h-full flex flex-col">
                      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                        {product.imageUrl ? (
                          <img 
                            src={`/api/storage${product.imageUrl}`} 
                            alt={product.name}
                            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-secondary text-muted-foreground font-serif">
                            No Image
                          </div>
                        )}
                        <div className="absolute top-3 left-3 flex gap-2">
                          <span className="bg-background/90 backdrop-blur-sm text-xs font-medium px-2.5 py-1 rounded shadow-sm text-foreground">
                            {product.category}
                          </span>
                          {!product.inStock && (
                            <span className="bg-destructive/90 backdrop-blur-sm text-xs font-medium px-2.5 py-1 rounded shadow-sm text-destructive-foreground">
                              Out of Stock
                            </span>
                          )}
                        </div>
                      </div>
                      <CardContent className="p-5 flex flex-col flex-1">
                        <h3 className="font-serif text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">
                          {product.name}
                        </h3>
                        <p className="text-primary font-medium mt-auto text-lg">
                          ₹{(product.price ?? 0).toLocaleString('en-IN')}
                          {product.unit && <span className="text-muted-foreground text-sm font-normal"> / {product.unit}</span>}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
