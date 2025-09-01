import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  RefreshCw, 
  Mail, 
  BarChart3, 
  Pause,
  Clock,
  CheckCircle,
  XCircle
} from "lucide-react";
import Header from "@/components/Header";
import type { Job } from "@shared/schema";

export default function Jobs() {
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

  const { data: jobs, isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
    retry: false,
  });

  const dailyLoopMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/jobs/daily");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Success",
        description: "Daily loop executed successfully! Trend analysis, content generation, and distribution completed.",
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
        description: "Failed to execute daily loop",
        variant: "destructive",
      });
    },
  });

  const getJobIcon = (type: string) => {
    switch (type) {
      case "daily_loop":
        return RefreshCw;
      case "email_campaign":
        return Mail;
      case "analytics_report":
        return BarChart3;
      default:
        return Play;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-success/10 text-success";
      case "completed":
        return "bg-success/10 text-success";
      case "paused":
        return "bg-muted text-muted-foreground";
      case "failed":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />;
      case "completed":
        return <CheckCircle className="w-4 h-4 text-success" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  if (jobsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header 
        title="Jobs" 
        description="Manage your automation tasks and workflows" 
      />

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Automation Jobs</h2>
        <Button 
          onClick={() => dailyLoopMutation.mutate()}
          disabled={dailyLoopMutation.isPending}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          data-testid="button-run-daily-loop"
        >
          {dailyLoopMutation.isPending ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Run Daily Loop
            </>
          )}
        </Button>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobs?.length ? (
          jobs.map((job) => {
            const JobIcon = getJobIcon(job.type);
            return (
              <Card key={job.id}>
                <CardHeader>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      job.type === 'daily_loop' ? 'bg-primary/10' :
                      job.type === 'email_campaign' ? 'bg-accent/10' :
                      'bg-purple-100'
                    }`}>
                      <JobIcon className={`w-6 h-6 ${
                        job.type === 'daily_loop' ? 'text-primary' :
                        job.type === 'email_campaign' ? 'text-accent' :
                        'text-purple-600'
                      }`} />
                    </div>
                    <Badge className={getStatusColor(job.status || "paused")} data-testid={`job-status-${job.id}`}>
                      {job.status || "paused"}
                    </Badge>
                  </div>
                  <CardTitle data-testid={`job-name-${job.id}`}>{job.name}</CardTitle>
                  <CardDescription data-testid={`job-description-${job.id}`}>
                    {job.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground" data-testid={`job-last-run-${job.id}`}>
                      {job.lastRun 
                        ? `Last run: ${new Date(job.lastRun).toLocaleDateString()}`
                        : "Never run"
                      }
                    </span>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      data-testid={`button-view-details-${job.id}`}
                    >
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full text-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <RefreshCw className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No jobs found</h3>
            <p className="text-muted-foreground mb-4">Get started by running your first daily loop</p>
            <Button 
              onClick={() => dailyLoopMutation.mutate()}
              disabled={dailyLoopMutation.isPending}
              data-testid="button-run-first-daily-loop"
            >
              <Play className="w-4 h-4 mr-2" />
              Run Daily Loop
            </Button>
          </div>
        )}
      </div>

      {/* Recent Executions */}
      {jobs?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Executions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {jobs.slice(0, 5).map((job) => (
                <div key={job.id} className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(job.status || "paused")}
                    <div>
                      <p className="font-medium text-foreground" data-testid={`execution-name-${job.id}`}>
                        {job.name}
                      </p>
                      <p className="text-sm text-muted-foreground" data-testid={`execution-timestamp-${job.id}`}>
                        {job.lastRun 
                          ? `${new Date(job.lastRun).toLocaleDateString()} at ${new Date(job.lastRun).toLocaleTimeString()}${job.duration ? ` - Completed in ${job.duration}s` : ''}`
                          : "Not executed yet"
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <Badge className={getStatusColor(job.status || "paused")} data-testid={`execution-status-${job.id}`}>
                      {job.status || "paused"}
                    </Badge>
                    <Button variant="ghost" size="sm" data-testid={`button-view-log-${job.id}`}>
                      View Log
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
