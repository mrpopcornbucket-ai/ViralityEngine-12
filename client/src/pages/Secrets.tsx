import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, AlertCircle, ExternalLink } from "lucide-react";
import Header from "@/components/Header";

export default function Secrets() {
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

  // Mock environment variables check (in real implementation, this would come from backend)
  const secrets = [
    {
      category: "Payment Processing",
      keys: [
        { name: "STRIPE_SECRET_KEY", present: true, required: true, description: "Stripe secret key for payment processing" },
        { name: "STRIPE_WEBHOOK_SECRET", present: true, required: true, description: "Webhook secret for Stripe events" },
      ]
    },
    {
      category: "Shipping (Optional)",
      keys: [
        { name: "SHIPPO_TOKEN", present: false, required: false, description: "Shippo API token for shipping labels" },
      ]
    },
    {
      category: "Meta / Instagram / Facebook",
      keys: [
        { name: "META_APP_ID", present: false, required: true, description: "Meta app ID for social media integration" },
        { name: "META_APP_SECRET", present: false, required: true, description: "Meta app secret" },
        { name: "META_PAGE_ID", present: false, required: true, description: "Facebook page ID" },
        { name: "IG_BUSINESS_ID", present: false, required: true, description: "Instagram business account ID" },
        { name: "META_ACCESS_TOKEN", present: false, required: true, description: "Long-lived Meta access token" },
        { name: "META_AD_ACCOUNT_ID", present: false, required: false, description: "Meta ad account ID for ad creation" },
        { name: "META_PIXEL_ID", present: false, required: false, description: "Meta pixel ID for conversion tracking" },
      ]
    },
    {
      category: "TikTok",
      keys: [
        { name: "TIKTOK_APP_ID", present: false, required: true, description: "TikTok app ID" },
        { name: "TIKTOK_APP_SECRET", present: false, required: true, description: "TikTok app secret" },
        { name: "TIKTOK_ACCESS_TOKEN", present: false, required: true, description: "TikTok API access token" },
        { name: "TIKTOK_ADVERTISER_ID", present: false, required: false, description: "TikTok advertiser ID for ads" },
      ]
    },
    {
      category: "YouTube / Google",
      keys: [
        { name: "GOOGLE_CLIENT_ID", present: false, required: true, description: "Google OAuth client ID" },
        { name: "GOOGLE_CLIENT_SECRET", present: false, required: true, description: "Google OAuth client secret" },
        { name: "GOOGLE_REFRESH_TOKEN", present: false, required: true, description: "Google OAuth refresh token" },
        { name: "GOOGLE_ADS_CUSTOMER_ID", present: false, required: false, description: "Google Ads customer ID" },
        { name: "YOUTUBE_API_KEY", present: false, required: true, description: "YouTube Data API key" },
        { name: "YT_CHANNEL_ID", present: false, required: true, description: "YouTube channel ID" },
      ]
    },
    {
      category: "Reddit",
      keys: [
        { name: "REDDIT_CLIENT_ID", present: false, required: true, description: "Reddit app client ID" },
        { name: "REDDIT_SECRET", present: false, required: true, description: "Reddit app secret" },
        { name: "REDDIT_REFRESH_TOKEN", present: false, required: true, description: "Reddit refresh token" },
        { name: "REDDIT_USERNAME", present: false, required: true, description: "Reddit username for posting" },
      ]
    },
    {
      category: "Application",
      keys: [
        { name: "BASE_URL", present: true, required: true, description: "Application base URL for webhooks and smart links" },
      ]
    }
  ];

  const getStatusIcon = (present: boolean, required: boolean) => {
    if (present) {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    } else if (required) {
      return <XCircle className="w-5 h-5 text-red-600" />;
    } else {
      return <AlertCircle className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getStatusBadge = (present: boolean, required: boolean) => {
    if (present) {
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Present</Badge>;
    } else if (required) {
      return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Missing</Badge>;
    } else {
      return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Optional</Badge>;
    }
  };

  const totalRequired = secrets.reduce((acc, category) => 
    acc + category.keys.filter(key => key.required).length, 0
  );
  const totalPresent = secrets.reduce((acc, category) => 
    acc + category.keys.filter(key => key.present && key.required).length, 0
  );
  const completionPercentage = Math.round((totalPresent / totalRequired) * 100);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header 
        title="API Keys & Secrets" 
        description="Configure your API keys and secrets for full autopilot functionality" 
      />

      {/* Progress Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Setup Progress
            <Badge variant={completionPercentage === 100 ? "default" : "secondary"}>
              {completionPercentage}% Complete
            </Badge>
          </CardTitle>
          <CardDescription>
            {totalPresent} of {totalRequired} required secrets are configured
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {completionPercentage === 100 
              ? "All required secrets are configured! Your autopilot system is ready." 
              : "Configure the remaining secrets to unlock full autopilot functionality."
            }
          </p>
        </CardContent>
      </Card>

      {/* Secrets by Category */}
      <div className="space-y-6">
        {secrets.map((category) => (
          <Card key={category.category}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {category.category}
                <Badge variant="outline">
                  {category.keys.filter(k => k.present).length} / {category.keys.length} configured
                </Badge>
              </CardTitle>
              <CardDescription>
                {category.category === "Payment Processing" && "Required for checkout and order processing"}
                {category.category === "Shipping (Optional)" && "For automatic shipping label generation"}
                {category.category === "Meta / Instagram / Facebook" && "For Instagram and Facebook posting and ads"}
                {category.category === "TikTok" && "For TikTok video posting and advertising"}
                {category.category === "YouTube / Google" && "For YouTube posting and Google Ads integration"}
                {category.category === "Reddit" && "For Reddit posting and community engagement"}
                {category.category === "Application" && "Core application configuration"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {category.keys.map((secret) => (
                  <div key={secret.name} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(secret.present, secret.required)}
                        <div>
                          <h4 className="font-medium font-mono text-sm">{secret.name}</h4>
                          <p className="text-sm text-muted-foreground">{secret.description}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(secret.present, secret.required)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Setup Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How to Add Secrets</CardTitle>
          <CardDescription>
            Follow these steps to configure your API keys and secrets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">1</div>
              <div>
                <h4 className="font-medium">Navigate to Secrets</h4>
                <p className="text-sm text-muted-foreground">Go to your Replit project's "Secrets" tab in the left sidebar.</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">2</div>
              <div>
                <h4 className="font-medium">Add Required Keys</h4>
                <p className="text-sm text-muted-foreground">Add each required secret key shown above with their corresponding values.</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">3</div>
              <div>
                <h4 className="font-medium">Restart Application</h4>
                <p className="text-sm text-muted-foreground">After adding secrets, restart your application to load the new values.</p>
              </div>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <h4 className="font-medium mb-2">API Documentation Links:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" 
                 className="flex items-center gap-1 text-blue-600 hover:underline">
                Stripe API Keys <ExternalLink className="w-3 h-3" />
              </a>
              <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer" 
                 className="flex items-center gap-1 text-blue-600 hover:underline">
                Meta Developer Console <ExternalLink className="w-3 h-3" />
              </a>
              <a href="https://developers.tiktok.com/" target="_blank" rel="noopener noreferrer" 
                 className="flex items-center gap-1 text-blue-600 hover:underline">
                TikTok for Developers <ExternalLink className="w-3 h-3" />
              </a>
              <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" 
                 className="flex items-center gap-1 text-blue-600 hover:underline">
                Google Cloud Console <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}