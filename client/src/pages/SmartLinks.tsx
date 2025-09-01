import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Link as LinkIcon, 
  ExternalLink, 
  Copy, 
  BarChart3, 
  Eye,
  MousePointer,
  TrendingUp,
  Calendar
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { SmartLink } from "@shared/sqlite-schema";

const createLinkSchema = z.object({
  originalUrl: z.string().url("Please enter a valid URL"),
  campaign: z.string().min(1, "Campaign name is required"),
  source: z.string().min(1, "Source is required"),
  medium: z.string().min(1, "Medium is required"),
  content: z.string().optional(),
  term: z.string().optional(),
});

function CreateLinkDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof createLinkSchema>>({
    resolver: zodResolver(createLinkSchema),
    defaultValues: {
      originalUrl: "",
      campaign: "",
      source: "",
      medium: "",
      content: "",
      term: "",
    },
  });

  const createLinkMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createLinkSchema>) => {
      return await apiRequest("POST", "/api/links/generate", data);
    },
    onSuccess: () => {
      toast({
        title: "Smart Link Created",
        description: "Your trackable link has been generated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/links'] });
      setIsOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create smart link",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof createLinkSchema>) => {
    createLinkMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-link">
          <Plus className="w-4 h-4 mr-2" />
          Create Smart Link
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Smart Link</DialogTitle>
          <DialogDescription>
            Generate a trackable link with UTM parameters for campaign analytics.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="originalUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Destination URL</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="https://example.com/product" 
                      {...field} 
                      data-testid="input-original-url"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="campaign"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Campaign</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="summer_sale_2024" 
                        {...field} 
                        data-testid="input-campaign"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Source</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="instagram, tiktok, email" 
                        {...field} 
                        data-testid="input-source"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="medium"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medium</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="social, email, cpc" 
                        {...field} 
                        data-testid="input-medium"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="hero_banner, cta_button" 
                        {...field} 
                        data-testid="input-content"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="term"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Term (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="keywords for paid campaigns" 
                      {...field} 
                      data-testid="input-term"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                data-testid="button-cancel-link"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createLinkMutation.isPending}
                data-testid="button-submit-link"
              >
                {createLinkMutation.isPending ? "Creating..." : "Create Link"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function LinkCard({ link }: { link: SmartLink }) {
  const { toast } = useToast();

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Link copied to clipboard.",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy link to clipboard.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card data-testid={`card-link-${link.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base font-medium" data-testid={`text-link-campaign-${link.id}`}>
              {link.campaign}
            </CardTitle>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Badge variant="outline" data-testid={`badge-link-source-${link.id}`}>
                {link.source}
              </Badge>
              <Badge variant="outline" data-testid={`badge-link-medium-${link.id}`}>
                {link.medium}
              </Badge>
            </div>
          </div>
          <div className="flex space-x-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(link.smartUrl)}
              data-testid={`button-copy-link-${link.id}`}
            >
              <Copy className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              data-testid={`button-view-link-${link.id}`}
            >
              <a href={link.smartUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Smart URL:</p>
            <p className="text-sm font-mono bg-gray-50 dark:bg-gray-900 p-2 rounded text-wrap break-all" data-testid={`text-smart-url-${link.id}`}>
              {link.smartUrl}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="text-lg font-semibold" data-testid={`text-clicks-${link.id}`}>
                {link.analytics?.clickCount || 0}
              </div>
              <div className="text-muted-foreground">Clicks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold" data-testid={`text-conversions-${link.id}`}>
                {link.analytics?.conversionCount || 0}
              </div>
              <div className="text-muted-foreground">Conversions</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold" data-testid={`text-ctr-${link.id}`}>
                {link.analytics?.clickThroughRate ? (link.analytics.clickThroughRate * 100).toFixed(1) : 0}%
              </div>
              <div className="text-muted-foreground">CTR</div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground pt-2 border-t">
            Created: {new Date(link.createdAt).toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SmartLinks() {
  const { data: links, isLoading } = useQuery<SmartLink[]>({
    queryKey: ['/api/links'],
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const totalClicks = links?.reduce((acc, link) => acc + (link.analytics?.clickCount || 0), 0) || 0;
  const totalConversions = links?.reduce((acc, link) => acc + (link.analytics?.conversionCount || 0), 0) || 0;
  const avgCTR = links?.length 
    ? links.reduce((acc, link) => acc + (link.analytics?.clickThroughRate || 0), 0) / links.length 
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-smart-links">Smart Links</h1>
          <p className="text-muted-foreground" data-testid="text-links-description">
            Create trackable links with UTM parameters and monitor campaign performance.
          </p>
        </div>
        <CreateLinkDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-base">
              <LinkIcon className="w-5 h-5 mr-2 text-blue-500" />
              Total Links
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-links">
              {links?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Smart links created</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-base">
              <MousePointer className="w-5 h-5 mr-2 text-green-500" />
              Total Clicks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-clicks">
              {totalClicks.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Across all links</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-base">
              <TrendingUp className="w-5 h-5 mr-2 text-purple-500" />
              Conversions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-conversions">
              {totalConversions.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Total conversions tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-base">
              <BarChart3 className="w-5 h-5 mr-2 text-orange-500" />
              Avg CTR
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-avg-ctr">
              {(avgCTR * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Click-through rate</p>
          </CardContent>
        </Card>
      </div>

      {!links || links.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <div className="mx-auto h-16 w-16 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center mb-4">
                <LinkIcon className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2" data-testid="text-no-links">
                No Smart Links Yet
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto" data-testid="text-links-empty">
                Create your first smart link to start tracking campaign performance with UTM parameters.
              </p>
              <CreateLinkDialog />
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold" data-testid="heading-your-links">Your Smart Links</h2>
            <Badge variant="outline" data-testid="badge-links-count">
              {links.length} Links
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {links.map((link) => (
              <LinkCard key={link.id} link={link} />
            ))}
          </div>
        </div>
      )}

      {links && links.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>UTM Parameter Guide</CardTitle>
            <CardDescription>
              Understanding how to structure your UTM parameters for better tracking
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium">Required Parameters:</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">utm_campaign</span>
                    <span className="text-muted-foreground">Campaign identifier</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">utm_source</span>
                    <span className="text-muted-foreground">Traffic source</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">utm_medium</span>
                    <span className="text-muted-foreground">Marketing medium</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium">Optional Parameters:</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">utm_content</span>
                    <span className="text-muted-foreground">Content variation</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">utm_term</span>
                    <span className="text-muted-foreground">Paid keywords</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}