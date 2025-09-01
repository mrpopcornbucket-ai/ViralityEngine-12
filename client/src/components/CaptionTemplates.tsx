import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Copy, Plus, Edit, Trash2, Sparkles, Hash } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CaptionTemplate {
  id: string;
  name: string;
  category: string;
  template: string;
  hashtags: string[];
  platforms: string[];
}

export default function CaptionTemplates() {
  const { toast } = useToast();
  
  const [templates] = useState<CaptionTemplate[]>([
    {
      id: '1',
      name: 'Product Launch',
      category: 'Launch',
      template: '🚀 Introducing {{product_name}}! {{product_description}} \n\nGet yours today with {{discount_code}} for {{discount_percentage}}% off! \n\nLink in bio 👆',
      hashtags: ['#newproduct', '#launch', '#innovation', '#deals'],
      platforms: ['instagram', 'facebook', 'tiktok']
    },
    {
      id: '2',
      name: 'Flash Sale',
      category: 'Promotion',
      template: '⚡ FLASH SALE ALERT! ⚡\n\n{{product_name}} is {{discount_percentage}}% OFF for the next 24 hours only!\n\nDon\'t miss out - grab yours now! {{emoji_fire}}',
      hashtags: ['#flashsale', '#limited', '#deal', '#hurry'],
      platforms: ['instagram', 'twitter', 'facebook']
    },
    {
      id: '3',
      name: 'Behind The Scenes',
      category: 'Engagement',
      template: 'Behind the scenes at {{company_name}}! {{bts_description}}\n\nWhat would you like to see more of? Drop a comment below! 👇',
      hashtags: ['#bts', '#behindthescenes', '#team', '#process'],
      platforms: ['instagram', 'tiktok', 'youtube']
    },
    {
      id: '4',
      name: 'Customer Review',
      category: 'Social Proof',
      template: '❤️ Customer love! \n\n"{{review_text}}" - {{customer_name}}\n\nThank you for choosing {{company_name}}! Your feedback means the world to us 🙏',
      hashtags: ['#customerreview', '#testimonial', '#happy', '#grateful'],
      platforms: ['instagram', 'facebook', 'linkedin']
    },
    {
      id: '5',
      name: 'Educational Content',
      category: 'Education',
      template: '💡 Did you know? {{educational_fact}}\n\n{{explanation}}\n\nSave this post for later and share with someone who needs to know this!',
      hashtags: ['#didyouknow', '#learn', '#tips', '#education'],
      platforms: ['instagram', 'linkedin', 'twitter']
    }
  ]);

  const [selectedTemplate, setSelectedTemplate] = useState<CaptionTemplate | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState('');
  const [variables, setVariables] = useState<Record<string, string>>({});

  const extractVariables = (template: string) => {
    const matches = template.match(/\{\{([^}]+)\}\}/g);
    return matches ? matches.map(match => match.slice(2, -2)) : [];
  };

  const generateCaption = () => {
    if (!selectedTemplate) return;
    
    let caption = selectedTemplate.template;
    const templateVars = extractVariables(caption);
    
    // Replace variables with user input
    templateVars.forEach(variable => {
      const value = variables[variable] || `[${variable}]`;
      caption = caption.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), value);
    });
    
    // Add hashtags
    const hashtagString = selectedTemplate.hashtags.join(' ');
    caption = `${caption}\n\n${hashtagString}`;
    
    setGeneratedCaption(caption);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Caption copied to clipboard",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleVariableChange = (variable: string, value: string) => {
    setVariables(prev => ({ ...prev, [variable]: value }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Templates List */}
      <Card>
        <CardHeader>
          <CardTitle>Caption Templates</CardTitle>
          <CardDescription>Pre-built templates for consistent, engaging social media posts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {templates.map((template) => (
              <div 
                key={template.id} 
                className={`p-4 border rounded-lg cursor-pointer transition-all ${
                  selectedTemplate?.id === template.id ? 'bg-primary/5 border-primary' : 'hover:bg-muted'
                }`}
                onClick={() => setSelectedTemplate(template)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium">{template.name}</h4>
                    <Badge variant="outline" className="text-xs mt-1">{template.category}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); /* Edit functionality */ }}>
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); copyToClipboard(template.template); }}>
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  {template.template.split('\n')[0].replace(/\{\{[^}]+\}\}/g, '[variable]')}
                </p>
                
                <div className="flex flex-wrap gap-1 mb-2">
                  {template.hashtags.slice(0, 3).map((hashtag) => (
                    <span key={hashtag} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                      {hashtag}
                    </span>
                  ))}
                  {template.hashtags.length > 3 && (
                    <span className="text-xs text-muted-foreground">+{template.hashtags.length - 3} more</span>
                  )}
                </div>
                
                <div className="flex gap-1">
                  {template.platforms.map((platform) => (
                    <Badge key={platform} variant="secondary" className="text-xs capitalize">
                      {platform}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          <Separator className="my-4" />
          
          <Button className="w-full" variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Create New Template
          </Button>
        </CardContent>
      </Card>

      {/* Caption Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Caption Generator
          </CardTitle>
          <CardDescription>
            {selectedTemplate ? `Generate caption using "${selectedTemplate.name}" template` : 'Select a template to start generating'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selectedTemplate ? (
            <div className="space-y-4">
              {/* Template Preview */}
              <div className="p-3 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Template Preview:</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-line">
                  {selectedTemplate.template}
                </p>
              </div>

              {/* Variable Inputs */}
              {extractVariables(selectedTemplate.template).length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium">Fill in the variables:</h4>
                  {extractVariables(selectedTemplate.template).map((variable) => (
                    <div key={variable}>
                      <label className="text-sm font-medium capitalize">
                        {variable.replace(/_/g, ' ')}
                      </label>
                      <Input
                        placeholder={`Enter ${variable.replace(/_/g, ' ')}`}
                        value={variables[variable] || ''}
                        onChange={(e) => handleVariableChange(variable, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Generate Button */}
              <Button onClick={generateCaption} className="w-full">
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Caption
              </Button>

              {/* Generated Caption */}
              {generatedCaption && (
                <div className="space-y-3">
                  <Separator />
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">Generated Caption:</h4>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => copyToClipboard(generatedCaption)}
                      >
                        <Copy className="w-3 h-3 mr-2" />
                        Copy
                      </Button>
                    </div>
                    <Textarea
                      value={generatedCaption}
                      onChange={(e) => setGeneratedCaption(e.target.value)}
                      rows={6}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Character count: {generatedCaption.length}
                    </p>
                  </div>
                  
                  {/* Platform-specific info */}
                  <div className="text-xs text-muted-foreground">
                    <p>📱 Instagram: {generatedCaption.length}/2200 characters</p>
                    <p>🎵 TikTok: {generatedCaption.length}/2200 characters</p>
                    <p>📺 YouTube: Title should be under 100 chars for best visibility</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Hash className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select a template from the left to start generating captions</p>
              <p className="text-sm">Templates help maintain consistent voice and style</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}