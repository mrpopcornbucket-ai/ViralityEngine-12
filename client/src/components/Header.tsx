import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export default function Header({ title = "Dashboard", description = "Track your marketing performance and revenue growth", action }: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">{title}</h1>
        <p className="text-muted-foreground" data-testid="page-description">{description}</p>
      </div>
      <div className="flex items-center space-x-4">
        {action}
        <Button variant="ghost" size="icon" data-testid="button-notifications">
          <Bell className="w-5 h-5" />
        </Button>
        <Button variant="ghost" size="icon" data-testid="button-search">
          <Search className="w-5 h-5" />
        </Button>
        <Button 
          variant="outline" 
          onClick={() => window.location.href = '/api/logout'}
          data-testid="button-logout"
        >
          Logout
        </Button>
      </div>
    </header>
  );
}
