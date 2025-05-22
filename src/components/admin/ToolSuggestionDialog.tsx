
'use client';

import type { SuggestedToolIdea } from '@/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Edit, Sparkles } from 'lucide-react';

interface ToolSuggestionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  suggestedTools: SuggestedToolIdea[];
}

export default function ToolSuggestionDialog({
  isOpen,
  onOpenChange,
  suggestedTools,
}: ToolSuggestionDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Sparkles className="mr-2 h-5 w-5 text-primary" />
            AI Generated Tool Ideas
          </DialogTitle>
          <DialogDescription>
            Review these AI-generated tool ideas. Click "Import &amp; Edit" to pre-fill the new tool form with an idea. You'll need to verify and add website URLs and other details.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] p-1 pr-4">
          {suggestedTools.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No suggestions available at the moment. Try again later.</p>
          ) : (
            <div className="space-y-4 py-2">
              {suggestedTools.map((tool, index) => (
                <div key={index} className="p-4 border rounded-lg bg-card shadow-sm">
                  <h3 className="font-semibold text-lg text-primary">{tool.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1 mb-2">{tool.brief_description}</p>
                  <div className="mb-3">
                    <span className="text-xs font-medium text-muted-foreground mr-2">Suggested Categories:</span>
                    {tool.potential_category_names.map(catName => (
                      <Badge key={catName} variant="secondary" className="mr-1 mb-1 text-xs">{catName}</Badge>
                    ))}
                  </div>
                  <Button size="sm" asChild variant="outline">
                    <Link href={`/admin/new?name=${encodeURIComponent(tool.name)}&description=${encodeURIComponent(tool.brief_description)}&category_names=${encodeURIComponent(tool.potential_category_names.join(','))}`}>
                      <Edit className="mr-2 h-4 w-4" /> Import &amp; Edit
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
