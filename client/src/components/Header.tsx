import { Bell, Search, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  onMobileMenuToggle?: () => void;
}

export default function Header({ title = "Dashboard", description = "Track your marketing performance and revenue growth", action, onMobileMenuToggle }: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-3 sm:px-6 py-4 flex items-center justify-between">
      <div className="flex-1 min-w-0">
        <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate" data-testid="page-title">{title}</h1>
        <p className="text-sm text-muted-foreground hidden sm:block" data-testid="page-description">{description}</p>
      </div>
      <div className="flex items-center space-x-2 sm:space-x-4">
        {action}
        {/* Mobile hamburger menu */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="md:hidden" 
          onClick={onMobileMenuToggle}
          data-testid="button-mobile-menu"
        >
          <Menu className="w-5 h-5" />
        </Button>
        {/* Desktop navigation icons */}
        <div className="hidden md:flex items-center space-x-4">
          <Button variant="ghost" size="icon" data-testid="button-notifications">
            <Bell className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" data-testid="button-search">
            <Search className="w-5 h-5" />
          </Button>
        </div>
        <Button 
          variant="outline" 
          onClick={() => window.location.href = '/api/logout'}
          data-testid="button-logout"
          className="text-xs sm:text-sm px-2 sm:px-4"
        >
          Logout
        </Button>
      </div>
    </header>
  );
}