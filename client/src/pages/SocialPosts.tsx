import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Send, Calendar, CheckCircle, Clock, XCircle, Video, ImageIcon } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiFacebook, SiX, SiLinkedin } from "react-icons/si";
import Header from "@/components/Header";
import type { Post, Account, Asset } from "@shared/sqlite-schema";

export default function SocialPosts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: posts, isLoading: postsLoading } = useQuery<Post[]>({
    queryKey: ["/api/social-posts"],
    retry: false,
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    retry: false,
  });

  const { data: assets } = useQuery<Asset[]>({
    queryKey: ["/api/assets"],
    retry: false,
  });

  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      await apiRequest("POST", "/api/social-posts", postData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-posts"] });
      toast({
        title: "Success",
        description: "Social media post created successfully",
      });
      setIsDialogOpen(false);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create post",
        variant: "destructive",
      });
    },
  });

  const handlePostSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const formData = new FormData(e.currentTarget);
    const postData = {
      content: formData.get('content') as string,
      accountId: formData.get('accountId') as string,
      assetId: formData.get('assetId') as string || null,
      hashtags: (formData.get('hashtags') as string)?.split(',').map(tag => tag.trim()).filter(Boolean) || [],
      scheduledAt: formData.get('scheduledFor') ? new Date(formData.get('scheduledFor') as string) : null,
      status: formData.get('scheduledFor') ? 'scheduled' : 'draft',
    };

    createPostMutation.mutate(postData);
  };

  const getPlatformIcon = (platform: string): JSX.Element => {
    switch (platform) {
      case "instagram":
        return <SiInstagram className="w-4 h-4 text-pink-600" />;
      case "tiktok":
        return <SiTiktok className="w-4 h-4 text-black dark:text-white" />;
      case "youtube":
        return <SiYoutube className="w-4 h-4 text-red-600" />;
      case "facebook":
        return <SiFacebook className="w-4 h-4 text-blue-600" />;
      case "twitter":
        return <SiX className="w-4 h-4 text-black dark:text-white" />;
      case "linkedin":
        return <SiLinkedin className="w-4 h-4 text-blue-700" />;
      default:
        return <div className="w-4 h-4 bg-gray-400 rounded" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "published":
        return <Badge className="bg-success/10 text-success"><CheckCircle className="w-3 h-3 mr-1" />Published</Badge>;
      case "scheduled":
        return <Badge variant="outline"><Calendar className="w-3 h-3 mr-1" />Scheduled</Badge>;
      case "draft":
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Draft</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (postsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const activeAccounts = accounts?.filter(acc => acc.isActive) || [];
  const readyAssets = assets?.filter(asset => asset.status === 'ready') || [];

  return (
    <div className="space-y-6">
      <Header
        title="Social Media Posts"
        description="Create, schedule, and manage your social media content across all platforms"
        action={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-post" disabled={activeAccounts.length === 0}>
                <Plus className="mr-2 h-4 w-4" />
                Create Post
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create Social Media Post</DialogTitle>
                <DialogDescription>
                  Create a new post to share across your connected social media accounts
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePostSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="accountId">Account</Label>
                  <Select name="accountId" required>
                    <SelectTrigger data-testid="select-account">
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          <div className="flex items-center space-x-2">
                            {getPlatformIcon(account.platform)}
                            <span>{account.accountName}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content">Caption</Label>
                  <Textarea
                    id="content"
                    name="content"
                    placeholder="Write your post caption..."
                    required
                    rows={4}
                    data-testid="input-post-content"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assetId">Media Asset (Optional)</Label>
                  <Select name="assetId">
                    <SelectTrigger data-testid="select-asset">
                      <SelectValue placeholder="Select asset (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No asset</SelectItem>
                      {readyAssets.map((asset) => (
                        <SelectItem key={asset.id} value={asset.id}>
                          <div className="flex items-center space-x-2">
                            {asset.type === 'video' ? (
                              <Video className="w-4 h-4" />
                            ) : (
                              <ImageIcon className="w-4 h-4" />
                            )}
                            <span>{asset.title}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hashtags">Hashtags (comma-separated)</Label>
                  <Input
                    id="hashtags"
                    name="hashtags"
                    placeholder="#viral #marketing #trending"
                    data-testid="input-hashtags"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scheduledFor">Schedule (Optional)</Label>
                  <Input
                    id="scheduledFor"
                    name="scheduledFor"
                    type="datetime-local"
                    data-testid="input-schedule-time"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel-post">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createPostMutation.isPending} data-testid="button-confirm-post">
                    {createPostMutation.isPending ? "Creating..." : "Create Post"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {activeAccounts.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="mx-auto h-12 w-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                <Send className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No accounts connected</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Connect your social media accounts first to start creating posts.
              </p>
              <div className="mt-6">
                <Button onClick={() => window.location.href = '/social-accounts'} data-testid="button-go-to-accounts">
                  Connect Accounts
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent Posts</CardTitle>
          <CardDescription>
            Track your published and scheduled social media content
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!posts || posts.length === 0 ? (
            <div className="text-center py-8">
              <Send className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No posts yet</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Create your first social media post to get started.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Content</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Scheduled</TableHead>
                  <TableHead>Engagement</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.map((post) => {
                  return (
                    <TableRow key={post.id} data-testid={`row-post-${post.id}`}>
                      <TableCell className="max-w-xs">
                        <div className="truncate" data-testid={`text-post-content-${post.id}`}>
                          {post.content}
                        </div>
                        {post.hashtags && post.hashtags.length > 0 && (
                          <div className="text-sm text-muted-foreground mt-1" data-testid={`text-hashtags-${post.id}`}>
                            {post.hashtags.slice(0, 3).join(' ')}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1" data-testid={`text-platforms-${post.id}`}>
                          {(() => {
                            const account = accounts?.find(acc => acc.id === post.accountId);
                            return account ? getPlatformIcon(account.platform) : <div className="w-4 h-4 bg-gray-400 rounded" />;
                          })()}
                          <span className="text-sm ml-2">{(() => {
                            const account = accounts?.find(acc => acc.id === post.accountId);
                            return account?.accountName ?? 'Unknown';
                          })()}</span>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`status-post-${post.id}`}>{getStatusBadge(post.status)}</TableCell>
                      <TableCell data-testid={`text-scheduled-${post.id}`}>
                        {post.scheduledAt ? new Date(post.scheduledAt).toLocaleString() : '-'}
                      </TableCell>
                      <TableCell data-testid={`text-engagement-${post.id}`}>
                        {post.engagement ? (
                          <div className="text-sm">
                            👁️ {(post.engagement as any).views || 0} | 
                            ❤️ {(post.engagement as any).likes || 0} | 
                            💬 {(post.engagement as any).comments || 0}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell data-testid={`text-post-created-${post.id}`}>
                        {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}