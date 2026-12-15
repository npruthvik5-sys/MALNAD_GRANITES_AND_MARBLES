import React from "react";
import { Link } from "wouter";
import { ArrowRight, Star, Truck, ShieldCheck } from "lucide-react";
import { useListFeaturedProducts } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: featuredProducts, isLoading } = useListFeaturedProducts();

  return (
    <div className="w-full flex flex-col">
      {/* Hero Section */}
      <section className="relative bg-secondary overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070')] bg-cover bg-center opacity-10 mix-blend-multiply pointer-events-none" />
        <div className="container mx-auto px-4 py-24 md:py-32 relative z-10">
          <div className="max-w-2xl">
            <span className="inline-block py-1 px-3 rounded-full bg-primary/10 text-primary text-sm font-medium tracking-wide mb-6">
              Malnad's Trusted Building Materials Supplier
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-foreground leading-tight mb-6">
              Quality that lasts, <br className="hidden md:block" />
              built for your home.
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg leading-relaxed">
              Premium granite, tiles, bathware, and sanitaryware from the heart of Karnataka. 
              Decades of family expertise ensuring you get the finest quality at honest prices.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/products">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  Explore Collection
                  <ArrowRight size={18} />
                </Button>
              </Link>
              <Link href="/products?category=Tiles">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-background/50 backdrop-blur-sm">
                  Browse Tiles
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Markers */}
      <section className="border-y border-border bg-card">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-border">
            <div className="flex items-center gap-4 md:px-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Star size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Premium Quality</h3>
                <p className="text-sm text-muted-foreground">Hand-picked materials</p>
              </div>
            </div>
            <div className="flex items-center gap-4 pt-8 md:pt-0 md:px-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Honest Pricing</h3>
                <p className="text-sm text-muted-foreground">Direct from source</p>
              </div>
            </div>
            <div className="flex items-center gap-4 pt-8 md:pt-0 md:px-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Truck size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Reliable Delivery</h3>
                <p className="text-sm text-muted-foreground">Across the region</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-serif font-bold text-foreground mb-3">Featured Products</h2>
              <p className="text-muted-foreground">Our most popular and highly rated selections.</p>
            </div>
            <Link href="/products" className="hidden sm:flex text-primary font-medium hover:underline items-center gap-1">
              View all <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoading ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="flex flex-col space-y-3">
                  <Skeleton className="h-[250px] w-full rounded-lg" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-4 w-[150px]" />
                  </div>
                </div>
              ))
            ) : featuredProducts?.length === 0 ? (
              <div className="col-span-full text-center py-12 bg-secondary rounded-lg border border-border">
                <p className="text-muted-foreground">No featured products at the moment.</p>
              </div>
            ) : (
              featuredProducts?.map((product) => (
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
                      <h3 className="font-serif text-xl font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                        {product.name}
                      </h3>
                      <p className="text-primary font-medium mt-auto text-lg">
                        ₹{(product.price ?? 0).toLocaleString('en-IN')}
                        {product.unit && <span className="text-muted-foreground text-sm font-normal"> / {product.unit}</span>}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))
            )}
          </div>
          
          <div className="mt-10 sm:hidden">
            <Link href="/products">
              <Button variant="outline" className="w-full">
                View all products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 bg-secondary border-t border-border">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-serif font-bold text-foreground mb-12">Browse by Category</h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-[780px] mx-auto">
            {[
              { name: "Granite", desc: "Slabs & countertops" },
              { name: "Tiles", desc: "Floor, wall & vitrified" },
              { name: "Bathware", desc: "Basins, showers & tubs" }
            ].map((cat, index) => (
              <Link
                key={cat.name}
                href={`/products?category=${encodeURIComponent(cat.name)}`}
                onClick={() => {
                  window.history.scrollRestoration = "manual";
                  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                  document.documentElement.scrollTop = 0;
                  document.body.scrollTop = 0;
                }}
                className={index === 2 ? "col-span-2 w-1/2 mx-auto sm:col-span-1 sm:w-auto" : ""}
              >
                <div className="bg-card border border-border rounded-lg p-6 hover:border-primary hover:shadow-md transition-all group cursor-pointer">
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary mb-2">{cat.name}</h3>
                  <p className="text-sm text-muted-foreground">{cat.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
