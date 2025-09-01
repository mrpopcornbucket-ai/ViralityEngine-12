import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Upload, Video, Image, ExternalLink, Trash2, Eye, Edit3 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Asset } from "@shared/sqlite-schema";

const uploadSchema = z.object({
  title: z.string().min(1, "Title is required"),
  caption: z.string().optional(),
  ctaText: z.string().optional(),
  ctaUrl: z.string().url().optional().or(z.literal("")),
});

const editSchema = z.object({
  title: z.string().min(1, "Title is required"),
  caption: z.string().optional(),
  ctaText: z.string().optional(),
  ctaUrl: z.string().url().optional().or(z.literal("")),
});

function AssetUploadDialog() {
  const [file, setFile] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof uploadSchema>>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      title: "",
      caption: "",
      ctaText: "",
      ctaUrl: "",
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: z.infer<typeof uploadSchema> & { file: File }) => {
      const formData = new FormData();
      formData.append('file', data.file);
      formData.append('title', data.title);
      if (data.caption) formData.append('caption', data.caption);
      if (data.ctaText) formData.append('ctaText', data.ctaText);
      if (data.ctaUrl) formData.append('ctaUrl', data.ctaUrl);

      const response = await fetch('/api/assets/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Asset Uploaded",
        description: "Your asset is being processed and will be ready shortly.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/assets'] });
      setIsOpen(false);
      form.reset();
      setFile(null);
    },
    onError: (error: any) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload asset",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof uploadSchema>) => {
    if (!file) {
      toast({
        title: "No File Selected",
        description: "Please select a video or image file to upload.",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({ ...data, file });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-upload-asset">
          <Upload className="w-4 h-4 mr-2" />
          Upload Asset
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Video or Image</DialogTitle>
          <DialogDescription>
            Upload video or image content with CTA links for your marketing campaigns.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="file">File</Label>
              <Input
                id="file"
                type="file"
                accept="video/*,image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                data-testid="input-asset-file"
              />
              {file && (
                <p className="text-sm text-muted-foreground mt-1">
                  Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter asset title" {...field} data-testid="input-asset-title" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="caption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Caption</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter caption for social media posts" 
                      {...field} 
                      data-testid="input-asset-caption"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ctaText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CTA Text</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Buy Now, Learn More, etc." 
                        {...field} 
                        data-testid="input-asset-cta-text"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ctaUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CTA URL</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="https://..." 
                        {...field} 
                        data-testid="input-asset-cta-url"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                data-testid="button-cancel-upload"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploadMutation.isPending || !file}
                data-testid="button-submit-upload"
              >
                {uploadMutation.isPending ? "Uploading..." : "Upload"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function AssetEditDialog({ asset }: { asset: Asset }) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      title: asset.title,
      caption: asset.caption || "",
      ctaText: asset.ctaText || "",
      ctaUrl: asset.ctaUrl || "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: z.infer<typeof editSchema>) => {
      return await apiRequest("PUT", `/api/assets/${asset.id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Asset Updated",
        description: "Asset details have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/assets'] });
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update asset",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof editSchema>) => {
    updateMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-edit-asset-${asset.id}`}>
          <Edit3 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Asset</DialogTitle>
          <DialogDescription>
            Update the asset title, caption, and CTA information.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input {...field} data-testid="input-edit-title" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="caption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Caption</FormLabel>
                  <FormControl>
                    <Textarea {...field} data-testid="input-edit-caption" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ctaText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CTA Text</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-cta-text" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ctaUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CTA URL</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-cta-url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                data-testid="button-submit-edit"
              >
                {updateMutation.isPending ? "Updating..." : "Update"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function AssetCard({ asset }: { asset: Asset }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/assets/${asset.id}`);
    },
    onSuccess: () => {
      toast({
        title: "Asset Deleted",
        description: "Asset has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/assets'] });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete asset",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'processing': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'failed': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  return (
    <Card data-testid={`card-asset-${asset.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-2">
            {asset.type === 'video' ? (
              <Video className="w-5 h-5 text-blue-500" />
            ) : (
              <Image className="w-5 h-5 text-green-500" />
            )}
            <div>
              <CardTitle className="text-sm font-medium" data-testid={`text-asset-title-${asset.id}`}>
                {asset.title}
              </CardTitle>
              <Badge 
                className={`text-xs ${getStatusColor(asset.status)}`}
                data-testid={`badge-asset-status-${asset.id}`}
              >
                {asset.status}
              </Badge>
            </div>
          </div>
          <div className="flex space-x-1">
            <AssetEditDialog asset={asset} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              data-testid={`button-delete-asset-${asset.id}`}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {asset.thumbnailPath && (
          <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-md mb-3 overflow-hidden">
            <img
              src={`/api/assets/${asset.id}/thumbnail`}
              alt={asset.title}
              className="w-full h-full object-cover"
              data-testid={`img-asset-thumbnail-${asset.id}`}
            />
          </div>
        )}
        
        {asset.caption && (
          <p className="text-sm text-muted-foreground mb-2" data-testid={`text-asset-caption-${asset.id}`}>
            {asset.caption}
          </p>
        )}
        
        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Format:</span>
            <span data-testid={`text-asset-format-${asset.id}`}>{asset.format?.toUpperCase()}</span>
          </div>
          {asset.resolution && (
            <div className="flex justify-between">
              <span>Resolution:</span>
              <span data-testid={`text-asset-resolution-${asset.id}`}>{asset.resolution}</span>
            </div>
          )}
          {asset.duration && (
            <div className="flex justify-between">
              <span>Duration:</span>
              <span data-testid={`text-asset-duration-${asset.id}`}>{Math.round(asset.duration)}s</span>
            </div>
          )}
          {asset.fileSize && (
            <div className="flex justify-between">
              <span>Size:</span>
              <span data-testid={`text-asset-size-${asset.id}`}>
                {(asset.fileSize / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
          )}
        </div>
        
        {asset.ctaText && asset.ctaUrl && (
          <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-950 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium" data-testid={`text-asset-cta-${asset.id}`}>
                {asset.ctaText}
              </span>
              <Button 
                variant="link" 
                size="sm" 
                asChild
                data-testid={`link-asset-cta-${asset.id}`}
              >
                <a href={asset.ctaUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-3 h-3" />
                </a>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Assets() {
  const { data: assets, isLoading } = useQuery({
    queryKey: ['/api/assets'],
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-assets">Assets</h1>
          <p className="text-muted-foreground" data-testid="text-assets-description">
            Upload and manage your video and image content with CTA links for marketing campaigns.
          </p>
        </div>
        <AssetUploadDialog />
      </div>

      {!assets || assets.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2" data-testid="text-no-assets">No Assets Yet</h3>
              <p className="text-muted-foreground mb-4" data-testid="text-assets-empty">
                Start by uploading your first video or image asset to begin your marketing campaigns.
              </p>
              <AssetUploadDialog />
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assets.map((asset: Asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      )}
    </div>
  );
}