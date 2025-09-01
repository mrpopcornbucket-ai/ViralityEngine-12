import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, Clock, Zap, Users } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiFacebook, SiX, SiLinkedin } from "react-icons/si";
import Header from "@/components/Header";
import type { Account, Asset, Campaign } from "@shared/sqlite-schema";

export default function BulkScheduler() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [scheduleType, setScheduleType] = useState('optimal');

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

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    retry: false,
  });

  const { data: assets } = useQuery<Asset[]>({
    queryKey: ["/api/assets"],
    retry: false,
  });

  const { data: campaigns } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
    retry: false,
  });

  const bulkScheduleMutation = useMutation({
    mutationFn: async (scheduleData: any) => {
      await apiRequest("POST", "/api/schedule-bulk-posts", scheduleData);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-posts"] });
      toast({
        title: "Success",
        description: `Scheduled ${data.count} posts across selected platforms`,
      });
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
        description: "Failed to schedule posts",
        variant: "destructive",
      });
    },
  });

  const handleBulkSchedule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (selectedAccounts.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one social media account",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData(e.currentTarget);
    const scheduleData = {
      content: formData.get('content') as string,
      assetId: formData.get('assetId') as string || null,
      hashtags: (formData.get('hashtags') as string)?.split(',').map(tag => tag.trim()).filter(Boolean) || [],
      accountIds: selectedAccounts,
      scheduleType,
      timeSlots: scheduleType === 'staggered' ? [
        formData.get('timeSlot1') as string,
        formData.get('timeSlot2') as string,
        formData.get('timeSlot3') as string,
      ].filter(Boolean) : [],
    };

    bulkScheduleMutation.mutate(scheduleData);
  };

  const handleAccountToggle = (accountId: string) => {
    setSelectedAccounts(prev => 
      prev.includes(accountId) 
        ? prev.filter(id => id !== accountId)
        : [...prev, accountId]
    );
  };

  const getPlatformIcon = (platform: string) => {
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

  const activeAccounts = accounts?.filter(acc => acc.status === 'active') || [];
  const readyAssets = assets?.filter(asset => asset.status === 'ready') || [];

  return (
    <div className="space-y-6">
      <Header
        title="Bulk Content Scheduler"
        description="Schedule posts across multiple social media platforms with intelligent timing"
      />

      <Card>
        <CardHeader>
          <CardTitle>Schedule Across Platforms</CardTitle>
          <CardDescription>
            Create and schedule posts to multiple social media accounts simultaneously
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeAccounts.length === 0 ? (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No accounts connected</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Connect your social media accounts first to start bulk scheduling.
              </p>
              <div className="mt-6">
                <Button onClick={() => window.location.href = '/social-accounts'} data-testid="button-go-to-accounts">
                  Connect Accounts
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBulkSchedule} className="space-y-6">
              {/* Account Selection */}
              <div className="space-y-3">
                <Label>Select Accounts</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeAccounts.map((account) => (
                    <div
                      key={account.id}
                      className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedAccounts.includes(account.id)
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted'
                      }`}
                      onClick={() => handleAccountToggle(account.id)}
                      data-testid={`checkbox-account-${account.id}`}
                    >
                      <Checkbox
                        checked={selectedAccounts.includes(account.id)}
                        onChange={() => handleAccountToggle(account.id)}
                      />
                      {getPlatformIcon(account.platform)}
                      <span className="text-sm">{account.accountName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Content */}
              <div className="space-y-2">
                <Label htmlFor="content">Post Content</Label>
                <Textarea
                  id="content"
                  name="content"
                  placeholder="Write your post content that will be shared across all selected platforms..."
                  required
                  rows={4}
                  data-testid="input-bulk-content"
                />
              </div>

              {/* Asset Selection */}
              <div className="space-y-2">
                <Label htmlFor="assetId">Media Asset (Optional)</Label>
                <Select name="assetId">
                  <SelectTrigger data-testid="select-bulk-asset">
                    <SelectValue placeholder="Select asset to attach (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No asset</SelectItem>
                    {readyAssets.map((asset) => (
                      <SelectItem key={asset.id} value={asset.id}>
                        <div className="flex items-center space-x-2">
                          {asset.type === 'video' ? '🎥' : '🖼️'}
                          <span>{asset.title}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Hashtags */}
              <div className="space-y-2">
                <Label htmlFor="hashtags">Hashtags</Label>
                <Input
                  id="hashtags"
                  name="hashtags"
                  placeholder="#viral #marketing #trending"
                  data-testid="input-bulk-hashtags"
                />
              </div>

              {/* Schedule Type */}
              <div className="space-y-3">
                <Label>Scheduling Strategy</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div
                    className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      scheduleType === 'optimal'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:bg-muted'
                    }`}
                    onClick={() => setScheduleType('optimal')}
                    data-testid="option-optimal-timing"
                  >
                    <Zap className="w-5 h-5 text-primary" />
                    <div>
                      <div className="font-medium">Optimal Timing</div>
                      <div className="text-sm text-muted-foreground">Best times for each platform</div>
                    </div>
                  </div>
                  <div
                    className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      scheduleType === 'immediate'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:bg-muted'
                    }`}
                    onClick={() => setScheduleType('immediate')}
                    data-testid="option-immediate-posting"
                  >
                    <Clock className="w-5 h-5 text-primary" />
                    <div>
                      <div className="font-medium">Post Now</div>
                      <div className="text-sm text-muted-foreground">Publish immediately</div>
                    </div>
                  </div>
                  <div
                    className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      scheduleType === 'staggered'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:bg-muted'
                    }`}
                    onClick={() => setScheduleType('staggered')}
                    data-testid="option-staggered-timing"
                  >
                    <Calendar className="w-5 h-5 text-primary" />
                    <div>
                      <div className="font-medium">Staggered</div>
                      <div className="text-sm text-muted-foreground">Custom time slots</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Staggered Time Slots */}
              {scheduleType === 'staggered' && (
                <div className="space-y-3">
                  <Label>Time Slots</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="timeSlot1" className="text-sm">Slot 1</Label>
                      <Input
                        id="timeSlot1"
                        name="timeSlot1"
                        type="datetime-local"
                        data-testid="input-time-slot-1"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="timeSlot2" className="text-sm">Slot 2</Label>
                      <Input
                        id="timeSlot2"
                        name="timeSlot2"
                        type="datetime-local"
                        data-testid="input-time-slot-2"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="timeSlot3" className="text-sm">Slot 3</Label>
                      <Input
                        id="timeSlot3"
                        name="timeSlot3"
                        type="datetime-local"
                        data-testid="input-time-slot-3"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <Button type="submit" disabled={bulkScheduleMutation.isPending || selectedAccounts.length === 0} data-testid="button-schedule-posts">
                  {bulkScheduleMutation.isPending ? "Scheduling..." : `Schedule ${selectedAccounts.length} Posts`}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Schedule Preview */}
      {selectedAccounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Schedule Preview</CardTitle>
            <CardDescription>
              Your content will be posted to {selectedAccounts.length} platform{selectedAccounts.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {selectedAccounts.map((accountId) => {
                const account = activeAccounts.find(acc => acc.id === accountId);
                if (!account) return null;
                
                return (
                  <div key={accountId} className="flex items-center space-x-3 p-2 bg-muted/50 rounded" data-testid={`preview-${accountId}`}>
                    {getPlatformIcon(account.platform)}
                    <span className="text-sm">{account.accountName}</span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {scheduleType === 'optimal' ? 'Optimal timing' : 
                       scheduleType === 'immediate' ? 'Post now' : 'Custom timing'}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}