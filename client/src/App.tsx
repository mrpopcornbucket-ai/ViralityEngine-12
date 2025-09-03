import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Products from "@/pages/Products";
import Assets from "@/pages/Assets";
import Videos from "@/pages/Videos";
import SocialAccounts from "@/pages/SocialAccounts";
import SocialPosts from "@/pages/SocialPosts";
import BulkScheduler from "@/pages/BulkScheduler";
import Jobs from "@/pages/Jobs";
import Analytics from "@/pages/Analytics";
import Customers from "@/pages/Customers";
import Campaigns from "@/pages/Campaigns";
import Settings from "@/pages/Settings";
import Checkout from "@/pages/Checkout";
import Secrets from "@/pages/Secrets";
import CaptionTemplatesPage from "@/pages/CaptionTemplates";
import Layout from "@/components/Layout";
import ErrorBoundary from "@/components/ErrorBoundary";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <Layout>
          <Route path="/" component={Dashboard} />
          <Route path="/products" component={Products} />
          <Route path="/assets" component={Assets} />
          <Route path="/videos" component={Videos} />
          <Route path="/social-accounts" component={SocialAccounts} />
          <Route path="/social-posts" component={SocialPosts} />
          <Route path="/bulk-scheduler" component={BulkScheduler} />
          <Route path="/jobs" component={Jobs} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/customers" component={Customers} />
          <Route path="/campaigns" component={Campaigns} />
          <Route path="/settings" component={Settings} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/secrets" component={Secrets} />
          <Route path="/caption-templates" component={CaptionTemplatesPage} />
        </Layout>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
