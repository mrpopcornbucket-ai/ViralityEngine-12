import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, Eye, Heart, MessageCircle, Share2, TrendingUp, Download } from "lucide-react";

interface TimelineEvent {
  id: string;
  timestamp: Date;
  type: 'post_published' | 'ad_launched' | 'link_clicked' | 'order_placed' | 'metric_updated';
  title: string;
  description: string;
  platform?: string;
  metrics?: {
    views?: number;
    likes?: number;
    comments?: number;
    clicks?: number;
    revenue?: number;
  };
  status: 'success' | 'pending' | 'error';
}

export default function TimelineView() {
  // Mock timeline data - in real app, this would come from API
  const [events] = useState<TimelineEvent[]>([
    {
      id: '1',
      timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 min ago
      type: 'post_published',
      title: 'Instagram Post Published',
      description: 'New product showcase post went live with auto-hashtags',
      platform: 'instagram',
      metrics: { views: 245, likes: 18, comments: 3 },
      status: 'success'
    },
    {
      id: '2',
      timestamp: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
      type: 'ad_launched',
      title: 'Meta Ad Campaign Started',
      description: 'Auto-scaled campaign for Product A launched with $50 budget',
      platform: 'meta',
      metrics: { clicks: 12, revenue: 125 },
      status: 'success'
    },
    {
      id: '3',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      type: 'link_clicked',
      title: 'Smart Link Performance',
      description: '15 clicks on spring-sale-2024 link from TikTok bio',
      platform: 'tiktok',
      metrics: { clicks: 15 },
      status: 'success'
    },
    {
      id: '4',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
      type: 'order_placed',
      title: 'Order Conversion',
      description: 'Customer purchased via Instagram story link',
      platform: 'instagram',
      metrics: { revenue: 89.99 },
      status: 'success'
    },
    {
      id: '5',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6), // 6 hours ago
      type: 'metric_updated',
      title: 'Analytics Sync Complete',
      description: 'Updated engagement metrics for all platforms',
      status: 'success'
    }
  ]);

  const getEventIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'post_published':
        return <Share2 className="w-4 h-4" />;
      case 'ad_launched':
        return <TrendingUp className="w-4 h-4" />;
      case 'link_clicked':
        return <Eye className="w-4 h-4" />;
      case 'order_placed':
        return <Download className="w-4 h-4" />;
      case 'metric_updated':
        return <Calendar className="w-4 h-4" />;
    }
  };

  const getEventColor = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'post_published':
        return 'bg-blue-500';
      case 'ad_launched':
        return 'bg-green-500';
      case 'link_clicked':
        return 'bg-purple-500';
      case 'order_placed':
        return 'bg-orange-500';
      case 'metric_updated':
        return 'bg-gray-500';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) { // 24 hours
      return `${Math.floor(diffInMinutes / 60)}h ago`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }
  };

  const exportTimeline = () => {
    const csvContent = [
      'Timestamp,Type,Title,Description,Platform,Views,Likes,Comments,Clicks,Revenue,Status',
      ...events.map(event => [
        event.timestamp.toISOString(),
        event.type,
        `"${event.title}"`,
        `"${event.description}"`,
        event.platform || '',
        event.metrics?.views || '',
        event.metrics?.likes || '',
        event.metrics?.comments || '',
        event.metrics?.clicks || '',
        event.metrics?.revenue || '',
        event.status
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `timeline-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Activity Timeline</CardTitle>
            <CardDescription>Real-time view of all autopilot marketing activities</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportTimeline}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border"></div>
          
          <div className="space-y-6">
            {events.map((event, index) => (
              <div key={event.id} className="relative flex items-start gap-4">
                {/* Timeline node */}
                <div className={`flex items-center justify-center w-12 h-12 rounded-full ${getEventColor(event.type)} text-white shadow-lg z-10`}>
                  {getEventIcon(event.type)}
                </div>
                
                {/* Event content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-foreground">{event.title}</h4>
                    {event.platform && (
                      <Badge variant="outline" className="text-xs">
                        {event.platform}
                      </Badge>
                    )}
                    <Badge 
                      variant={event.status === 'success' ? 'default' : 'destructive'}
                      className="text-xs"
                    >
                      {event.status}
                    </Badge>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-2">{event.description}</p>
                  
                  {/* Metrics */}
                  {event.metrics && (
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                      {event.metrics.views && (
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {event.metrics.views.toLocaleString()}
                        </div>
                      )}
                      {event.metrics.likes && (
                        <div className="flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          {event.metrics.likes}
                        </div>
                      )}
                      {event.metrics.comments && (
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-3 h-3" />
                          {event.metrics.comments}
                        </div>
                      )}
                      {event.metrics.clicks && (
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {event.metrics.clicks} clicks
                        </div>
                      )}
                      {event.metrics.revenue && (
                        <div className="flex items-center gap-1 text-green-600 font-medium">
                          ${event.metrics.revenue}
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {formatTimeAgo(event.timestamp)}
                    <span>•</span>
                    <span>{event.timestamp.toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {events.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No activity yet. Your autopilot system will populate this timeline as it works.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}