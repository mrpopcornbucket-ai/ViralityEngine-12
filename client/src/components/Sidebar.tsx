import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  Rocket, 
  BarChart3, 
  Package, 
  Settings, 
  Users, 
  Megaphone, 
  User,
  TrendingUp,
  Video,
  Share2,
  Send,
  Calendar,
  Upload,
  Key,
  FileText,
  ChevronDown,
  ChevronRight,
  Wrench,
  X
} from "lucide-react";

// Main navigation items (always visible)
const mainNavigation = [
  { name: "Dashboard", href: "/", icon: BarChart3 },
  { name: "Analytics", href: "/analytics", icon: TrendingUp },
  { name: "Campaigns", href: "/campaigns", icon: Megaphone },
];

// Advanced tools (collapsible)
const advancedTools = [
  { name: "Products", href: "/products", icon: Package },
  { name: "Assets", href: "/assets", icon: Upload },
  { name: "Videos", href: "/videos", icon: Video },
  { name: "Social Accounts", href: "/social-accounts", icon: Share2 },
  { name: "Social Posts", href: "/social-posts", icon: Send },
  { name: "Caption Templates", href: "/caption-templates", icon: FileText },
  { name: "Bulk Scheduler", href: "/bulk-scheduler", icon: Calendar },
  { name: "Jobs", href: "/jobs", icon: Settings },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Secrets", href: "/secrets", icon: Key },
  { name: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  onClose?: () => void;
}

export default function Sidebar({ onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const [advancedToolsOpen, setAdvancedToolsOpen] = useState(false);

  // Check if any advanced tool is currently active to keep section open
  const isAdvancedToolActive = advancedTools.some(tool => tool.href === location);
  
  // Auto-open advanced tools if current page is in that section
  if (isAdvancedToolActive && !advancedToolsOpen) {
    setAdvancedToolsOpen(true);
  }

  const renderNavItem = (item: typeof mainNavigation[0]) => {
    const isActive = location === item.href;
    const Icon = item.icon;
    
    return (
      <Link key={item.name} href={item.href}>
        <div
          className={`flex items-center space-x-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
            isActive 
              ? "bg-primary text-primary-foreground" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
          onClick={onClose} // Close mobile menu when nav item is clicked
        >
          <Icon className="w-5 h-5" />
          <span>{item.name}</span>
        </div>
      </Link>
    );
  };

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col min-h-screen">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Rocket className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold text-foreground">Campaign Autopilot</span>
          </div>
          {/* Close button for mobile */}
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="md:hidden"
              data-testid="button-close-mobile-menu"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {/* Main Navigation */}
        {mainNavigation.map(renderNavItem)}
        
        {/* Advanced Tools Section */}
        <div className="pt-4">
          <button
            onClick={() => setAdvancedToolsOpen(!advancedToolsOpen)}
            className="flex items-center justify-between w-full px-3 py-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
            data-testid="nav-advanced-tools-toggle"
          >
            <div className="flex items-center space-x-3">
              <Wrench className="w-5 h-5" />
              <span className="font-medium">Advanced Tools</span>
            </div>
            {advancedToolsOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
          
          {/* Advanced Tools Menu */}
          {advancedToolsOpen && (
            <div className="mt-2 ml-4 space-y-1 border-l border-border pl-4">
              {advancedTools.map(renderNavItem)}
            </div>
          )}
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            {user?.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-primary-foreground" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-foreground" data-testid="user-name">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}` 
                : user?.email || 'User'}
            </p>
            <p className="text-xs text-muted-foreground" data-testid="user-email">
              {user?.email}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}