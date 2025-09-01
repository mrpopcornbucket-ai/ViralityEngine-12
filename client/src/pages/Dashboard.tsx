import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  DollarSign, 
  Package, 
  Percent, 
  Users, 
  Play,
  Plus,
  BarChart3,
  Download,
  ArrowUp
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { Job } from "@shared/schema";
import TestDashboard from "@/components/TestDashboard";
import TimelineView from "@/components/TimelineView";

// Define interfaces for the dashboard data
interface DashboardStats {
  totalRevenue: number;
  activeProducts: number;
  conversionRate: number;
  totalCustomers: number;
}

interface RevenueData {
  month: string;
  revenue: number;
}

interface ProductPerformance {
  name: string;
  sales: number;
}

export default function Dashboard() {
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

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    retry: false,
  });

  const { data: revenueData } = useQuery<RevenueData[]>({
    queryKey: ["/api/dashboard/revenue"],
    retry: false,
  });

  const { data: productPerformance } = useQuery<ProductPerformance[]>({
    queryKey: ["/api/dashboard/product-performance"],
    retry: false,
  });

  const { data: jobs } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
    retry: false,
  });

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const COLORS = ['hsl(222, 47%, 37%)', 'hsl(217, 91%, 60%)', 'hsl(160, 84%, 39%)'];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={`$${stats?.totalRevenue || "0"}`}
          change="+12.5%"
          icon={DollarSign}
          iconColor="success"
        />
        <StatCard
          title="Active Products"
          value={stats?.activeProducts || 0}
          change="+2 this month"
          icon={Package}
          iconColor="accent"
        />
        <StatCard
          title="Conversion Rate"
          value={`${stats?.conversionRate || "0"}%`}
          change="+0.3%"
          icon={Percent}
          iconColor="primary"
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers || 0}
          change="+156 this month"
          icon={Users}
          iconColor="purple"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Revenue Trend</CardTitle>
            </div>
            <select className="px-3 py-1 bg-input border border-border rounded-md text-sm" data-testid="select-revenue-period">
              <option>Last 30 days</option>
              <option>Last 90 days</option>
              <option>Last 6 months</option>
            </select>
          </CardHeader>
          <CardContent>
            <div className="h-64">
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
                    strokeWidth={2}
                    fill="hsla(222, 47%, 37%, 0.1)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Product Performance Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Product Performance</CardTitle>
            </div>
            <Button variant="ghost" size="sm" data-testid="button-view-all-products">
              View All
            </Button>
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
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Jobs */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Jobs</CardTitle>
              </div>
              <Button variant="ghost" size="sm" data-testid="button-view-all-jobs">
                View All Jobs
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {jobs?.slice(0, 3).map((job) => (
                  <div key={job.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full ${
                        job.status === 'completed' ? 'bg-success' : 
                        job.status === 'active' ? 'bg-accent animate-pulse' : 
                        'bg-muted-foreground'
                      }`} />
                      <div>
                        <p className="font-medium text-foreground" data-testid={`job-name-${job.id}`}>
                          {job.name}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`job-last-run-${job.id}`}>
                          {job.lastRun ? `Completed ${new Date(job.lastRun).toLocaleString()}` : 'Not run yet'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      job.status === 'completed' ? 'bg-success/10 text-success' :
                      job.status === 'active' ? 'bg-accent/10 text-accent' :
                      'bg-muted text-muted-foreground'
                    }`} data-testid={`job-status-${job.id}`}>
                      {job.status}
                    </span>
                  </div>
                )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    No jobs found. Create your first automation job.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button 
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                data-testid="button-run-daily-loop"
              >
                <Play className="w-4 h-4 mr-2" />
                Run Daily Loop
              </Button>
              <Button 
                variant="secondary"
                className="w-full"
                data-testid="button-add-product"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
              <Button 
                variant="secondary"
                className="w-full"
                data-testid="button-view-analytics"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                View Analytics
              </Button>
              <Button 
                variant="secondary"
                className="w-full"
                data-testid="button-export-data"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline and Testing */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <TimelineView />
        <TestDashboard />
      </div>
    </div>
  );
}
