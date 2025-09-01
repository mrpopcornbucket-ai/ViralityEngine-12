import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Header from "@/components/Header";
import StatCard from "@/components/StatCard";
import { DollarSign, TrendingUp, Target, Eye, Video, Share2, Users, FileText } from "lucide-react";

export default function Analytics() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: revenueData } = useQuery({
    queryKey: ["/api/dashboard/revenue"],
    retry: false,
  });

  const { data: productPerformance } = useQuery({
    queryKey: ["/api/dashboard/product-performance"],
    retry: false,
  });

  const { data: campaigns } = useQuery({
    queryKey: ["/api/campaigns"],
    retry: false,
  });

  const { data: videoAnalytics } = useQuery({
    queryKey: ["/api/analytics/videos"],
    retry: false,
  });

  const { data: socialAnalytics } = useQuery({
    queryKey: ["/api/analytics/social"],
    retry: false,
  });

  const COLORS = ['hsl(222, 47%, 37%)', 'hsl(217, 91%, 60%)', 'hsl(160, 84%, 39%)', 'hsl(38, 92%, 50%)'];

  // Mock additional analytics data
  const trafficData = [
    { source: "Organic", visits: 2456, conversions: 89 },
    { source: "Paid Ads", visits: 1892, conversions: 145 },
    { source: "Social", visits: 1234, conversions: 56 },
    { source: "Email", visits: 987, conversions: 78 },
  ];

  return (
    <div className="space-y-6">
      <Header 
        title="Analytics" 
        description="Deep insights into your marketing performance and revenue" 
      />

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Monthly Revenue"
          value={`$${stats?.totalRevenue || "0"}`}
          change="+12.5% vs last month"
          icon={DollarSign}
          iconColor="success"
        />
        <StatCard
          title="Video Content"
          value={`${videoAnalytics?.totalVideos || 0}`}
          change={`${videoAnalytics?.recentUploads || 0} this week`}
          icon={Video}
          iconColor="accent"
        />
        <StatCard
          title="Social Posts"
          value={`${socialAnalytics?.publishedPosts || 0}`}
          change={`${socialAnalytics?.recentPosts || 0} this week`}
          icon={Share2}
          iconColor="primary"
        />
        <StatCard
          title="Social Engagement"
          value={`${socialAnalytics?.totalEngagement || 0}`}
          change={`${socialAnalytics?.averageEngagement || 0} avg per post`}
          icon={Eye}
          iconColor="purple"
        />
      </div>

      {/* Video & Social Media Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Connected Accounts"
          value={`${socialAnalytics?.activeAccounts || 0}`}
          change={`${socialAnalytics?.totalAccounts || 0} total`}
          icon={Users}
          iconColor="blue"
        />
        <StatCard
          title="Ready Videos"
          value={`${videoAnalytics?.readyVideos || 0}`}
          change={`${videoAnalytics?.processingVideos || 0} processing`}
          icon={Video}
          iconColor="green"
        />
        <StatCard
          title="Scheduled Posts"
          value={`${socialAnalytics?.scheduledPosts || 0}`}
          change={`${socialAnalytics?.draftPosts || 0} drafts`}
          icon={FileText}
          iconColor="orange"
        />
        <StatCard
          title="Conversion Rate"
          value={`${stats?.conversionRate || "0"}%`}
          change="+0.3% vs last month"
          icon={Target}
          iconColor="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="hsl(222, 47%, 37%)" 
                    strokeWidth={3}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Traffic Sources */}
        <Card>
          <CardHeader>
            <CardTitle>Traffic Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trafficData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                  <XAxis dataKey="source" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="visits" fill="hsl(222, 47%, 37%)" />
                  <Bar dataKey="conversions" fill="hsl(217, 91%, 60%)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Performance */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Product Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={productPerformance || []}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="sales"
                    nameKey="name"
                    label
                  >
                    {(productPerformance || []).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Campaign Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Campaign Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Active Campaigns</span>
                <span className="font-semibold" data-testid="stat-active-campaigns">
                  {campaigns?.filter(c => c.status === 'active').length || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Budget</span>
                <span className="font-semibold" data-testid="stat-total-budget">
                  ${campaigns?.reduce((sum, c) => sum + Number(c.budget || 0), 0).toLocaleString() || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Spent</span>
                <span className="font-semibold" data-testid="stat-total-spent">
                  ${campaigns?.reduce((sum, c) => sum + Number(c.spent || 0), 0).toLocaleString() || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Avg. CTR</span>
                <span className="font-semibold" data-testid="stat-avg-ctr">2.8%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
