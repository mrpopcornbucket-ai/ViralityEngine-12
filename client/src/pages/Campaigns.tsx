import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Plus, Edit, Trash2, Mail, Users, DollarSign, Megaphone } from "lucide-react";
import CampaignForm from "@/components/CampaignForm";
import Header from "@/components/Header";
import StatCard from "@/components/StatCard";
import type { Campaign } from "@shared/schema";

export default function Campaigns() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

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

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      await apiRequest("DELETE", `/api/campaigns/${campaignId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({
        title: "Success",
        description: "Campaign deleted successfully",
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
        description: "Failed to delete campaign",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setIsDialogOpen(true);
  };

  const handleDelete = (campaignId: string) => {
    if (confirm("Are you sure you want to delete this campaign?")) {
      deleteMutation.mutate(campaignId);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingCampaign(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-success/10 text-success">Active</Badge>;
      case "paused":
        return <Badge variant="outline">Paused</Badge>;
      case "completed":
        return <Badge className="bg-accent/10 text-accent">Completed</Badge>;
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "email":
        return <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200">Email</Badge>;
      case "social":
        return <Badge variant="outline" className="bg-purple-50 text-purple-600 border-purple-200">Social</Badge>;
      case "paid":
        return <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200">Paid Ads</Badge>;
      case "content":
        return <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200">Content</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const calculateROI = (budget: string, spent: string, conversions: number) => {
    const budgetNum = Number(budget || 0);
    const spentNum = Number(spent || 0);
    if (spentNum === 0) return "N/A";
    // Simple ROI calculation: (Conversions * Avg Order Value - Spent) / Spent * 100
    const estimatedRevenue = conversions * 150; // Assume $150 avg order value
    const roi = ((estimatedRevenue - spentNum) / spentNum * 100).toFixed(1);
    return `${roi}%`;
  };

  const totalBudget = campaigns?.reduce((sum, c) => sum + Number(c.budget || 0), 0) || 0;
  const totalSpent = campaigns?.reduce((sum, c) => sum + Number(c.spent || 0), 0) || 0;
  const totalConversions = campaigns?.reduce((sum, c) => sum + (c.conversions || 0), 0) || 0;
  const activeCampaigns = campaigns?.filter(c => c.status === 'active').length || 0;

  if (campaignsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header 
        title="Campaigns" 
        description="Manage your marketing campaigns and track performance" 
      />

      {/* Campaign Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Active Campaigns"
          value={activeCampaigns}
          change={`${campaigns?.length || 0} total`}
          icon={Megaphone}
          iconColor="primary"
        />
        <StatCard
          title="Total Budget"
          value={`$${totalBudget.toLocaleString()}`}
          change={`$${totalSpent.toLocaleString()} spent`}
          icon={DollarSign}
          iconColor="success"
        />
        <StatCard
          title="Total Conversions"
          value={totalConversions}
          change="Across all campaigns"
          icon={Users}
          iconColor="accent"
        />
        <StatCard
          title="Avg. CTR"
          value="2.8%"
          change="+0.4% vs last month"
          icon={Mail}
          iconColor="purple"
        />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Campaign Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              data-testid="button-add-campaign"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>
                {editingCampaign ? "Edit Campaign" : "Create New Campaign"}
              </DialogTitle>
              <DialogDescription>
                {editingCampaign 
                  ? "Update campaign details below." 
                  : "Set up a new marketing campaign."}
              </DialogDescription>
            </DialogHeader>
            <CampaignForm 
              campaign={editingCampaign} 
              onSuccess={handleDialogClose}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Campaigns Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Budget / Spent</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>ROI</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns?.length ? (
                campaigns.map((campaign) => (
                  <TableRow key={campaign.id} className="hover:bg-muted/20">
                    <TableCell>
                      <div>
                        <div className="font-medium text-foreground" data-testid={`campaign-name-${campaign.id}`}>
                          {campaign.name}
                        </div>
                        <div className="text-sm text-muted-foreground" data-testid={`campaign-description-${campaign.id}`}>
                          {campaign.description}
                        </div>
                        {campaign.startDate && (
                          <div className="text-xs text-muted-foreground mt-1">
                            Started: {new Date(campaign.startDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell data-testid={`campaign-type-${campaign.id}`}>
                      {getTypeBadge(campaign.type)}
                    </TableCell>
                    <TableCell data-testid={`campaign-status-${campaign.id}`}>
                      {getStatusBadge(campaign.status || "draft")}
                    </TableCell>
                    <TableCell data-testid={`campaign-budget-${campaign.id}`}>
                      <div className="text-sm">
                        <div>${Number(campaign.budget || 0).toLocaleString()} budget</div>
                        <div className="text-muted-foreground">${Number(campaign.spent || 0).toLocaleString()} spent</div>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`campaign-performance-${campaign.id}`}>
                      <div className="text-sm">
                        <div>{campaign.impressions?.toLocaleString() || 0} impressions</div>
                        <div className="text-muted-foreground">{campaign.clicks || 0} clicks • {campaign.conversions || 0} conversions</div>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`campaign-roi-${campaign.id}`}>
                      {calculateROI(campaign.budget || "0", campaign.spent || "0", campaign.conversions || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEdit(campaign)}
                          data-testid={`button-edit-campaign-${campaign.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDelete(campaign.id)}
                          data-testid={`button-delete-campaign-${campaign.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No campaigns found. Create your first marketing campaign to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
