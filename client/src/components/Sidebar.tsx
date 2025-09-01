import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import type { User as UserType } from "@shared/sqlite-schema";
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
  FileText
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: BarChart3 },
  { name: "Products", href: "/products", icon: Package },
  { name: "Assets", href: "/assets", icon: Upload },
  { name: "Videos", href: "/videos", icon: Video },
  { name: "Social Accounts", href: "/social-accounts", icon: Share2 },
  { name: "Social Posts", href: "/social-posts", icon: Send },
  { name: "Caption Templates", href: "/caption-templates", icon: FileText },
  { name: "Bulk Scheduler", href: "/bulk-scheduler", icon: Calendar },
  { name: "Jobs", href: "/jobs", icon: Settings },
  { name: "Analytics", href: "/analytics", icon: TrendingUp },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Campaigns", href: "/campaigns", icon: Megaphone },
  { name: "Secrets", href: "/secrets", icon: Key },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Rocket className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-lg font-semibold text-foreground">Virality Engine</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => {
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
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </div>
            </Link>
          );
        })}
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
