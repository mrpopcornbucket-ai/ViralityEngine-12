import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Plus, Trash2, CheckCircle, XCircle, ExternalLink, RefreshCw } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiFacebook, SiX, SiLinkedin, SiReddit } from "react-icons/si";
import Header from "@/components/Header";
import type { Account } from "@shared/sqlite-schema";

const platforms = [
  { 
    id: 'instagram', 
    name: 'Instagram', 
    icon: SiInstagram, 
    color: 'text-pink-600',
    description: 'Connect your Instagram Business account to post photos and videos'
  },
  { 
    id: 'tiktok', 
    name: 'TikTok', 
    icon: SiTiktok, 
    color: 'text-black dark:text-white',
    description: 'Connect your TikTok Business account for video content'
  },
  { 
    id: 'youtube', 
    name: 'YouTube', 
    icon: SiYoutube, 
    color: 'text-red-600',
    description: 'Connect your YouTube channel to upload videos'
  },
  { 
    id: 'reddit', 
    name: 'Reddit', 
    icon: SiReddit, 
    color: 'text-orange-600',
    description: 'Connect your Reddit account for community posting'
  },
];

function ConnectAccountDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleConnect = async (platform: string) => {
    try {
      setIsConnecting(true);
      setSelectedPlatform(platform);
      
      // Get OAuth authorization URL
      const response = await apiRequest("GET", `/api/oauth/${platform}/authorize`);
      const { authUrl } = await response.json();
      
      // Open OAuth popup
      const popup = window.open(
        authUrl,
        'oauth',
        'width=600,height=600,scrollbars=yes,resizable=yes'
      );
      
      // Listen for OAuth completion
      const pollTimer = setInterval(() => {
        try {
          if (popup?.closed) {
            clearInterval(pollTimer);
            setIsConnecting(false);
            setSelectedPlatform(null);
            setIsOpen(false);
            
            // Refresh accounts
            queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
            
            toast({
              title: "Account Connected",
              description: `Successfully connected your ${platform} account.`,
            });
          }
        } catch (error) {
          // Popup may be on different domain, ignore access errors
        }
      }, 1000);
      
    } catch (error: any) {
      setIsConnecting(false);
      setSelectedPlatform(null);
      toast({
        title: "Connection Failed",
        description: error.message || `Failed to connect ${platform} account`,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-connect-account">
          <Plus className="mr-2 h-4 w-4" />
          Connect Account
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Connect Social Media Account</DialogTitle>
          <DialogDescription>
            Choose a platform to connect using secure OAuth authentication
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {platforms.map((platform) => {
            const Icon = platform.icon;
            const isThisPlatformConnecting = isConnecting && selectedPlatform === platform.id;
            
            return (
              <Card 
                key={platform.id} 
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => !isConnecting && handleConnect(platform.id)}
                data-testid={`card-connect-${platform.id}`}
              >
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center space-y-3">
                    <Icon className={`w-8 h-8 ${platform.color}`} />
                    <div>
                      <h3 className="font-medium" data-testid={`text-platform-${platform.id}`}>
                        {platform.name}
                      </h3>
                      <p className="text-xs text-muted-foreground" data-testid={`text-description-${platform.id}`}>
                        {platform.description}
                      </p>
                    </div>
                    {isThisPlatformConnecting ? (
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Connecting...</span>
                      </div>
                    ) : (
                      <Button variant="outline" size="sm" disabled={isConnecting}>
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Connect
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            <strong>Secure OAuth:</strong> Your login credentials are never stored. We only receive 
            authorized tokens to post on your behalf.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function SocialAccounts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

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

  const { data: accounts, isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: async (accountId: string) => {
      await apiRequest("DELETE", `/api/accounts/${accountId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      toast({
        title: "Account Disconnected",
        description: "Social media account has been disconnected successfully",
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
        description: "Failed to disconnect account",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (accountId: string, platform: string) => {
    if (confirm(`Are you sure you want to disconnect your ${platform} account?`)) {
      deleteMutation.mutate(accountId);
    }
  };

  const getPlatformIcon = (platform: string) => {
    const platformConfig = platforms.find(p => p.id === platform);
    if (platformConfig) {
      const Icon = platformConfig.icon;
      return <Icon className={`w-5 h-5 ${platformConfig.color}`} />;
    }
    return <div className="w-5 h-5 bg-gray-400 rounded" />;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
            <CheckCircle className="w-3 h-3 mr-1" />
            Active
          </Badge>
        );
      case 'expired':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">
            <RefreshCw className="w-3 h-3 mr-1" />
            Token Expired
          </Badge>
        );
      case 'error':
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Error
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <RefreshCw className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  if (accountsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header
        title="Social Media Accounts"
        description="Connect and manage your social media accounts for automated posting and marketing campaigns"
        action={<ConnectAccountDialog />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {platforms.map((platform) => {
          const connectedAccount = accounts?.find(acc => acc.platform === platform.id);
          const Icon = platform.icon;
          
          return (
            <Card key={platform.id} data-testid={`card-platform-${platform.id}`}>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <Icon className={`w-10 h-10 ${platform.color}`} />
                  <div>
                    <h3 className="font-medium" data-testid={`text-platform-name-${platform.id}`}>
                      {platform.name}
                    </h3>
                    {connectedAccount ? (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground" data-testid={`text-connected-account-${platform.id}`}>
                          {connectedAccount.accountName}
                        </p>
                        {getStatusBadge(connectedAccount.status)}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Not connected
                      </p>
                    )}
                  </div>
                  
                  {connectedAccount ? (
                    <div className="space-y-2 w-full">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        onClick={() => handleDelete(connectedAccount.id, platform.name)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-disconnect-${platform.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <ConnectAccountDialog />
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {accounts && accounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Connected Accounts</CardTitle>
            <CardDescription>
              Detailed view of all your connected social media accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Platform</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Connected</TableHead>
                  <TableHead>Last Activity</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id} data-testid={`row-account-${account.id}`}>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getPlatformIcon(account.platform)}
                        <span className="capitalize font-medium" data-testid={`text-platform-${account.id}`}>
                          {account.platform}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-account-name-${account.id}`}>
                      {account.accountName}
                    </TableCell>
                    <TableCell data-testid={`status-account-${account.id}`}>
                      {getStatusBadge(account.status)}
                    </TableCell>
                    <TableCell data-testid={`text-connected-${account.id}`}>
                      {new Date(account.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell data-testid={`text-last-activity-${account.id}`}>
                      {account.lastUsedAt 
                        ? new Date(account.lastUsedAt).toLocaleDateString()
                        : 'Never'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(account.id, account.platform)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-disconnect-${account.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {(!accounts || accounts.length === 0) && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <div className="mx-auto h-16 w-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-4">
                <ExternalLink className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2" data-testid="text-no-accounts">
                No Accounts Connected
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto" data-testid="text-accounts-empty">
                Connect your social media accounts to start automating your content marketing across multiple platforms.
              </p>
              <ConnectAccountDialog />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}