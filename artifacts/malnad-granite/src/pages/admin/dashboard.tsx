import React from "react";
import { Link } from "wouter";
import { useGetProductStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, CheckCircle, Star, Grid } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminDashboard() {
  const { data: stats, isLoading, isError } = useGetProductStats();

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive font-medium">Failed to load dashboard stats.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
        <Link href="/admin/products/new">
          <Button className="gap-2">
            <Package size={18} />
            Add New Product
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.totalProducts}</div>
          </CardContent>
        </Card>
        
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Stock</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.inStockCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.totalProducts > 0 
                ? `${Math.round((stats.inStockCount / stats.totalProducts) * 100)}% of total catalog`
                : 'No products'}
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Featured</CardTitle>
            <Star className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.featuredCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Displaying on homepage</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-serif">
            <Grid className="h-5 w-5 text-primary" />
            Category Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.categoryBreakdown.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center">No categories found.</p>
          ) : (
            <div className="space-y-4">
              {stats.categoryBreakdown.map((item, index) => (
                <div key={index} className="flex items-center">
                  <div className="w-32 font-medium text-sm text-foreground">{item.category}</div>
                  <div className="flex-1 ml-4 h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="bg-primary h-full rounded-full" 
                      style={{ 
                        width: `${stats.totalProducts > 0 ? (item.count / stats.totalProducts) * 100 : 0}%` 
                      }}
                    />
                  </div>
                  <div className="w-12 text-right text-sm text-muted-foreground font-medium">
                    {item.count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
