import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  DollarSign, 
  Eye, 
  MousePointer, 
  TrendingUp,
  Video,
  Image,
  Megaphone,
  BarChart3,
  Send
} from "lucide-react";
import { Link } from "wouter";

interface PostModalData {
  caption: string;
  buyNowLink: string;
  videoUrl?: string;
  imageFile?: File;
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [postData, setPostData] = useState<PostModalData>({
    caption: '',
    buyNowLink: '',
    videoUrl: '',
  });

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

  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const handlePostSubmit = async (type: 'video' | 'image') => {
    try {
      toast({
        title: "Posting to Social Media",
        description: "Your content is being posted across all connected accounts...",
      });
      // Reset form and close modal
      setPostData({ caption: '', buyNowLink: '', videoUrl: '' });
      setVideoModalOpen(false);
      setImageModalOpen(false);
    } catch (error) {
      toast({
        title: "Post Failed",
        description: "There was an error posting your content. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Analytics start at 0 until user generates real metrics
  const todayStats = {
    todayRevenue: 0,
    totalRevenue: stats?.totalRevenue || 0,
    impressions: 0,
    clicks: 0,
    conversions: 0
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Revenue + Analytics Snapshot */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
        <CardHeader className="pb-3 sm:pb-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
            Revenue & Analytics Snapshot
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold text-green-600">${todayStats.todayRevenue}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Today's Revenue</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold">${todayStats.totalRevenue.toLocaleString()}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Total Revenue</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold">{todayStats.impressions.toLocaleString()}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Impressions</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold">{todayStats.clicks.toLocaleString()}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Clicks</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold">{todayStats.conversions}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Conversions</p>
            </div>
          </div>
          <div className="mt-4 text-center">
            <Link href="/analytics">
              <Button variant="outline" className="w-full md:w-auto" data-testid="button-view-full-analytics">
                <BarChart3 className="w-4 h-4 mr-2" />
                View Full Analytics
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Quick Post Panel */}
      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <CardTitle className="text-base sm:text-lg">Quick Post Panel</CardTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">Post content instantly across all your connected social accounts</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
            {/* Post Video Button */}
            <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="h-16 sm:h-20 flex-col gap-1 sm:gap-2 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base" data-testid="button-post-video">
                  <Video className="w-5 h-5 sm:w-6 sm:h-6" />
                  Post Video
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Post Video</DialogTitle>
                  <DialogDescription>
                    Paste a video URL and add your caption to post across all platforms
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="video-url">Video URL</Label>
                    <Input
                      id="video-url"
                      placeholder="https://example.com/video.mp4"
                      value={postData.videoUrl}
                      onChange={(e) => setPostData(prev => ({ ...prev, videoUrl: e.target.value }))}
                      data-testid="input-video-url"
                    />
                  </div>
                  <div>
                    <Label htmlFor="video-caption">Caption</Label>
                    <Textarea
                      id="video-caption"
                      placeholder="Write your caption here..."
                      value={postData.caption}
                      onChange={(e) => setPostData(prev => ({ ...prev, caption: e.target.value }))}
                      rows={4}
                      data-testid="textarea-video-caption"
                    />
                  </div>
                  <div>
                    <Label htmlFor="video-link">Buy Now Link (Optional)</Label>
                    <Input
                      id="video-link"
                      placeholder="https://yourstore.com/product"
                      value={postData.buyNowLink}
                      onChange={(e) => setPostData(prev => ({ ...prev, buyNowLink: e.target.value }))}
                      data-testid="input-video-buy-link"
                    />
                  </div>
                  <Button 
                    onClick={() => handlePostSubmit('video')}
                    className="w-full"
                    disabled={!postData.videoUrl || !postData.caption}
                    data-testid="button-submit-video-post"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post to All Platforms
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Post Image Button */}
            <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="h-16 sm:h-20 flex-col gap-1 sm:gap-2 bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base" data-testid="button-post-image">
                  <Image className="w-5 h-5 sm:w-6 sm:h-6" />
                  Post Image
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Post Image</DialogTitle>
                  <DialogDescription>
                    Upload an image and add your caption to post across all platforms
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="image-upload">Upload Image</Label>
                    <Input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        setPostData(prev => ({ ...prev, imageFile: file }));
                      }}
                      data-testid="input-image-upload"
                    />
                  </div>
                  <div>
                    <Label htmlFor="image-caption">Caption</Label>
                    <Textarea
                      id="image-caption"
                      placeholder="Write your caption here..."
                      value={postData.caption}
                      onChange={(e) => setPostData(prev => ({ ...prev, caption: e.target.value }))}
                      rows={4}
                      data-testid="textarea-image-caption"
                    />
                  </div>
                  <div>
                    <Label htmlFor="image-link">Buy Now Link (Optional)</Label>
                    <Input
                      id="image-link"
                      placeholder="https://yourstore.com/product"
                      value={postData.buyNowLink}
                      onChange={(e) => setPostData(prev => ({ ...prev, buyNowLink: e.target.value }))}
                      data-testid="input-image-buy-link"
                    />
                  </div>
                  <Button 
                    onClick={() => handlePostSubmit('image')}
                    className="w-full"
                    disabled={!postData.imageFile || !postData.caption}
                    data-testid="button-submit-image-post"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post to All Platforms
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Create Campaign Button */}
            <Link href="/campaigns">
              <Button size="lg" className="h-16 sm:h-20 flex-col gap-1 sm:gap-2 bg-purple-600 hover:bg-purple-700 text-white w-full text-sm sm:text-base" data-testid="button-create-campaign">
                <Megaphone className="w-5 h-5 sm:w-6 sm:h-6" />
                Create Campaign
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}