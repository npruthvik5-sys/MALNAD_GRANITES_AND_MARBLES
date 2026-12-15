import React from "react";
import { Link } from "wouter";
import { ArrowLeft, CheckCircle2, XCircle, Tag, Info } from "lucide-react";
import { useGetProduct, getGetProductQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function ProductDetail({ id }: { id: string }) {
  const productId = parseInt(id, 10);
  
  const { data: product, isLoading, isError } = useGetProduct(productId, {
    query: {
      enabled: !isNaN(productId),
      queryKey: getGetProductQueryKey(productId)
    }
  });

  if (isNaN(productId) || isError) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-serif font-bold mb-4 text-foreground">Product not found</h2>
        <p className="text-muted-foreground mb-8">The product you're looking for doesn't exist or has been removed.</p>
        <Link href="/products">
          <Button>Back to Products</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-32 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <Skeleton className="aspect-square w-full rounded-lg" />
          <div className="space-y-6">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-8 w-1/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="bg-background min-h-[calc(100vh-4rem)]">
      <div className="container mx-auto px-4 py-8">
        <Link href="/products" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-8 text-sm font-medium">
          <ArrowLeft size={16} /> Back to all products
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Product Image */}
          <div className="bg-secondary rounded-xl overflow-hidden border border-border aspect-square relative flex items-center justify-center">
            {product.imageUrl ? (
              <img 
                src={`/api/storage${product.imageUrl}`} 
                alt={product.name}
                className="object-cover w-full h-full"
              />
            ) : (
              <div className="text-muted-foreground font-serif text-xl">
                No Image Available
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <div className="flex items-center gap-3 mb-3">
              <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 transition-colors border-none text-sm px-3 py-1">
                {product.category}
              </Badge>
              {product.featured && (
                <Badge variant="outline" className="border-accent text-accent">
                  Featured
                </Badge>
              )}
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-foreground mb-4 leading-tight">
              {product.name}
            </h1>

            <div className="text-3xl font-medium text-primary mb-6 flex items-baseline gap-2">
              ₹{(product.price ?? 0).toLocaleString('en-IN')}
              {product.unit && <span className="text-lg text-muted-foreground font-normal">/ {product.unit}</span>}
            </div>

            <div className="flex items-center gap-2 mb-8 text-sm">
              {product.inStock ? (
                <span className="flex items-center gap-1.5 text-green-600 font-medium">
                  <CheckCircle2 size={18} /> In Stock & Ready to Ship
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-destructive font-medium">
                  <XCircle size={18} /> Currently Out of Stock
                </span>
              )}
            </div>

            <div className="bg-card border border-border rounded-lg p-6 mb-8 shadow-sm">
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <Info size={18} className="text-primary" /> Description
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {product.description || "No description provided for this product."}
              </p>
            </div>

            <div className="mt-auto pt-6 border-t border-border">
              <p className="text-sm text-muted-foreground mb-4">
                Interested in this product? Visit our showroom or call us for exact measurements and bulk pricing.
              </p>
              <div className="flex gap-4">
                <Button size="lg" className="flex-1 text-base">
                  Contact Us
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
