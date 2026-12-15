import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateProduct, 
  useUpdateProduct, 
  useGetProduct,
  useListCategories,
  useRequestUploadUrl,
  getListProductsQueryKey,
  getGetProductQueryKey,
  getGetProductStatsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Upload, Loader2, Image as ImageIcon, X } from "lucide-react";
import { Link } from "wouter";

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  unit: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  inStock: z.boolean().default(true),
  featured: z.boolean().default(false),
  imageUrl: z.string().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function AdminProductForm({ id }: { id?: string }) {
  const isEdit = !!id;
  const productId = isEdit ? parseInt(id, 10) : undefined;
  
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [uploadingImage, setUploadingImage] = useState(false);

  const { data: categories, isLoading: isLoadingCategories } = useListCategories();
  
  const { data: product, isLoading: isLoadingProduct } = useGetProduct(productId as number, {
    query: {
      enabled: isEdit && !isNaN(productId as number),
      queryKey: getGetProductQueryKey(productId as number)
    }
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      unit: "sq ft",
      category: "",
      inStock: true,
      featured: false,
      imageUrl: "",
    },
  });

  // Initialize form with product data when editing
  useEffect(() => {
    if (product && isEdit) {
      form.reset({
        name: product.name,
        description: product.description || "",
        price: product.price ?? 0,
        unit: product.unit || "",
        category: product.category,
        inStock: product.inStock,
        featured: product.featured,
        imageUrl: product.imageUrl || "",
      });
    }
  }, [product, isEdit, form]);

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const requestUploadUrlMutation = useRequestUploadUrl();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file.",
        variant: "destructive"
      });
      return;
    }

    setUploadingImage(true);
    try {
      // 1. Get presigned URL
      const { uploadURL, objectPath } = await requestUploadUrlMutation.mutateAsync({
        data: {
          name: file.name,
          size: file.size,
          contentType: file.type
        }
      });

      // 2. Upload file directly to URL
      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload file to storage");
      }

      // 3. Set image URL in form
      form.setValue("imageUrl", objectPath, { shouldValidate: true });
      
      toast({
        title: "Image uploaded",
        description: "The product image has been uploaded successfully."
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error?.message || "There was an error uploading the image.",
        variant: "destructive"
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = () => {
    form.setValue("imageUrl", "", { shouldValidate: true });
  };

  const onSubmit = (data: ProductFormValues) => {
    if (isEdit && productId) {
      updateMutation.mutate({ id: productId, data }, {
        onSuccess: () => {
          toast({ title: "Product updated successfully" });
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
          queryClient.invalidateQueries({ queryKey: getGetProductStatsQueryKey() });
          setLocation("/admin/products");
        },
        onError: (error: any) => {
          toast({
            title: "Update failed",
            description: error?.message || "Something went wrong.",
            variant: "destructive"
          });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Product created successfully" });
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProductStatsQueryKey() });
          setLocation("/admin/products");
        },
        onError: (error: any) => {
          toast({
            title: "Creation failed",
            description: error?.message || "Something went wrong.",
            variant: "destructive"
          });
        }
      });
    }
  };

  if (isEdit && isLoadingProduct) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <Card>
          <CardContent className="p-6">
            <div className="space-y-6">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-32 w-full" />
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 mb-2">
        <Link href="/admin/products">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-serif font-bold text-foreground">
          {isEdit ? "Edit Product" : "Add New Product"}
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Info */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-border shadow-sm">
                <CardContent className="p-6 space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Absolute Black Granite" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Detailed product description..." 
                            className="min-h-[120px] resize-y" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price (₹) *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              step="1"
                              placeholder="0" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="unit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pricing Unit</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. sq ft, piece" {...field} />
                          </FormControl>
                          <FormDescription>Unit for the price shown above</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Settings */}
            <div className="space-y-6">
              {/* Image Upload */}
              <Card className="border-border shadow-sm">
                <CardContent className="p-6">
                  <h3 className="text-sm font-medium mb-4">Product Image</h3>
                  
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-4">
                          {field.value ? (
                            <div className="relative aspect-square rounded-md overflow-hidden bg-muted border border-border group">
                              <img 
                                src={`/api/storage${field.value}`} 
                                alt="Product preview" 
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Button 
                                  type="button" 
                                  variant="destructive" 
                                  size="sm"
                                  onClick={removeImage}
                                >
                                  <X className="mr-2 h-4 w-4" /> Remove
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="aspect-square rounded-md border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground bg-muted/30">
                              {uploadingImage ? (
                                <>
                                  <Loader2 className="h-8 w-8 animate-spin mb-2 text-primary" />
                                  <span className="text-sm">Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <ImageIcon className="h-10 w-10 mb-2 opacity-50" />
                                  <span className="text-sm text-center px-4 mb-4">
                                    No image uploaded
                                  </span>
                                  <div className="relative">
                                    <Input
                                      type="file"
                                      accept="image/*"
                                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                                      onChange={handleImageUpload}
                                      disabled={uploadingImage}
                                    />
                                    <Button type="button" variant="secondary" size="sm" className="pointer-events-none">
                                      <Upload className="mr-2 h-4 w-4" />
                                      Select Image
                                    </Button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Categorization & Status */}
              <Card className="border-border shadow-sm">
                <CardContent className="p-6 space-y-6">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category *</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isLoadingCategories ? "Loading..." : "Select category"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories?.map((cat) => (
                              <SelectItem key={cat.id} value={cat.name}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="inStock"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">In Stock</FormLabel>
                          <FormDescription>
                            Is this product available?
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="featured"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Featured</FormLabel>
                          <FormDescription>
                            Show on the homepage
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-border mt-8">
            <Link href="/admin/products">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={isSubmitting || uploadingImage}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Product"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
