import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  iconColor?: string;
}

export default function StatCard({ 
  title, 
  value, 
  change, 
  changeType = "positive", 
  icon: Icon,
  iconColor = "success"
}: StatCardProps) {
  const getChangeColor = () => {
    switch (changeType) {
      case "positive": return "text-success";
      case "negative": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getIconBgColor = () => {
    switch (iconColor) {
      case "success": return "bg-success/10";
      case "accent": return "bg-accent/10";
      case "primary": return "bg-primary/10";
      case "purple": return "bg-purple-100";
      default: return "bg-success/10";
    }
  };

  const getIconColor = () => {
    switch (iconColor) {
      case "success": return "text-success";
      case "accent": return "text-accent";
      case "primary": return "text-primary";
      case "purple": return "text-purple-600";
      default: return "text-success";
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground text-sm" data-testid={`stat-title-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {title}
          </p>
          <p className="text-2xl font-bold text-foreground" data-testid={`stat-value-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {value}
          </p>
          {change && (
            <p className={`text-sm flex items-center mt-1 ${getChangeColor()}`} data-testid={`stat-change-${title.toLowerCase().replace(/\s+/g, '-')}`}>
              <span>{change}</span>
            </p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getIconBgColor()}`}>
          <Icon className={`w-6 h-6 ${getIconColor()}`} />
        </div>
      </div>
    </Card>
  );
}
