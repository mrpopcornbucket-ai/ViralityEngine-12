import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, Clock, Play, RefreshCw } from "lucide-react";

interface TestResult {
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  message?: string;
  duration?: number;
}

export default function TestDashboard() {
  const { toast } = useToast();
  const [tests, setTests] = useState<TestResult[]>([
    { name: "Database Connection", status: 'pending' },
    { name: "Social Account Auth", status: 'pending' },
    { name: "Smart Link Generation", status: 'pending' },
    { name: "Post Scheduling", status: 'pending' },
    { name: "Analytics Data", status: 'pending' },
    { name: "Stripe Integration", status: 'pending' },
    { name: "Auto-Scale Rules", status: 'pending' },
    { name: "API Rate Limits", status: 'pending' },
  ]);

  const runTestsMutation = useMutation({
    mutationFn: async () => {
      setTests(prev => prev.map(test => ({ ...test, status: 'pending' })));
      
      const testFunctions = [
        { name: "Database Connection", fn: () => apiRequest("GET", "/api/test/database") },
        { name: "Social Account Auth", fn: () => apiRequest("GET", "/api/test/social-auth") },
        { name: "Smart Link Generation", fn: () => apiRequest("POST", "/api/test/smart-link") },
        { name: "Post Scheduling", fn: () => apiRequest("POST", "/api/test/post-schedule") },
        { name: "Analytics Data", fn: () => apiRequest("GET", "/api/test/analytics") },
        { name: "Stripe Integration", fn: () => apiRequest("POST", "/api/test/stripe") },
        { name: "Auto-Scale Rules", fn: () => apiRequest("GET", "/api/test/auto-scale") },
        { name: "API Rate Limits", fn: () => apiRequest("GET", "/api/test/rate-limit") },
      ];

      for (let i = 0; i < testFunctions.length; i++) {
        const test = testFunctions[i];
        
        setTests(prev => prev.map((t, idx) => 
          idx === i ? { ...t, status: 'running' } : t
        ));

        try {
          const start = Date.now();
          await test.fn();
          const duration = Date.now() - start;
          
          setTests(prev => prev.map((t, idx) => 
            idx === i ? { 
              ...t, 
              status: 'success', 
              message: `✅ Passed (${duration}ms)`,
              duration 
            } : t
          ));
        } catch (error: any) {
          setTests(prev => prev.map((t, idx) => 
            idx === i ? { 
              ...t, 
              status: 'error', 
              message: `❌ ${error.message || 'Test failed'}`
            } : t
          ));
        }

        // Small delay between tests
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    },
    onSuccess: () => {
      const successCount = tests.filter(t => t.status === 'success').length;
      const totalCount = tests.length;
      
      toast({
        title: "Tests Completed",
        description: `${successCount}/${totalCount} tests passed`,
        variant: successCount === totalCount ? "default" : "destructive",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Test Suite Failed",
        description: error.message || "Unable to run tests",
        variant: "destructive",
      });
    },
  });

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Passed</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Failed</Badge>;
      case 'running':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Running</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Pending</Badge>;
    }
  };

  const successCount = tests.filter(t => t.status === 'success').length;
  const errorCount = tests.filter(t => t.status === 'error').length;
  const runningCount = tests.filter(t => t.status === 'running').length;
  const progress = (successCount + errorCount) / tests.length * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          One-Click E2E Tests
          <Button 
            onClick={() => runTestsMutation.mutate()}
            disabled={runTestsMutation.isPending}
            className="flex items-center gap-2"
            data-testid="run-tests-button"
          >
            {runTestsMutation.isPending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {runTestsMutation.isPending ? 'Running Tests...' : 'Run All Tests'}
          </Button>
        </CardTitle>
        <CardDescription>
          Comprehensive end-to-end tests for your autopilot marketing system
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Progress Overview */}
          {runTestsMutation.isPending && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Test Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
              <div className="flex gap-4 text-sm">
                <span className="text-green-600">✅ {successCount} passed</span>
                <span className="text-red-600">❌ {errorCount} failed</span>
                <span className="text-blue-600">🔄 {runningCount} running</span>
              </div>
            </div>
          )}

          {/* Test Results */}
          <div className="space-y-3">
            {tests.map((test, index) => (
              <div key={test.name} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  {getStatusIcon(test.status)}
                  <div>
                    <h4 className="font-medium">{test.name}</h4>
                    {test.message && (
                      <p className="text-sm text-muted-foreground">{test.message}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {test.duration && (
                    <span className="text-xs text-muted-foreground">{test.duration}ms</span>
                  )}
                  {getStatusBadge(test.status)}
                </div>
              </div>
            ))}
          </div>

          {/* Test Coverage Info */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <h4 className="font-medium mb-2">What These Tests Cover:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-muted-foreground">
              <div>• Database connectivity and schema</div>
              <div>• Social platform authentication</div>
              <div>• Smart link generation and tracking</div>
              <div>• Post scheduling and automation</div>
              <div>• Analytics data collection</div>
              <div>• Payment processing integration</div>
              <div>• Auto-scaling rule execution</div>
              <div>• API rate limiting compliance</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}