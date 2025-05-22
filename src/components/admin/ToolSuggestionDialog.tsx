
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
import { Checkbox } from '@/components/ui/checkbox';
import { Edit, Sparkles, PlusSquare, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Label } from '@/components/ui/label';

interface ToolSuggestionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  suggestedTools: SuggestedToolIdea[];
  onBatchCreate: (selectedIdeas: SuggestedToolIdea[]) => void;
  isBatchCreating: boolean;
}

export default function ToolSuggestionDialog({
  isOpen,
  onOpenChange,
  suggestedTools,
  onBatchCreate,
  isBatchCreating,
}: ToolSuggestionDialogProps) {
  const [selectedIdeas, setSelectedIdeas] = useState<SuggestedToolIdea[]>([]);

  const handleToggleSelection = (idea: SuggestedToolIdea) => {
    setSelectedIdeas((prevSelected) =>
      prevSelected.find(selected => selected.name === idea.name) // Assuming name is unique for selection key
        ? prevSelected.filter((selected) => selected.name !== idea.name)
        : [...prevSelected, idea]
    );
  };
  
  const handleSelectAll = () => {
    if (selectedIdeas.length === suggestedTools.length) {
      setSelectedIdeas([]);
    } else {
      setSelectedIdeas([...suggestedTools]);
    }
  };

  const handleCreateSelected = () => {
    onBatchCreate(selectedIdeas);
  };

  // Reset selection when dialog closes or suggestedTools change
  useState(() => {
    if (!isOpen) {
      setSelectedIdeas([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);


  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) setSelectedIdeas([]); // Clear selection on close
    }}>
      <DialogContent className="sm:max-w-3xl"> {/* Increased width for checkboxes */}
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Sparkles className="mr-2 h-5 w-5 text-primary" />
            AI Generated Tool Ideas
          </DialogTitle>
          <DialogDescription>
            Review these AI-generated tool ideas. Select ideas and click "Create Selected as Drafts" to add them to your directory, or "Import & Edit" to pre-fill the new tool form with a single idea. Drafts will need website URLs and other details filled in later.
          </DialogDescription>
        </DialogHeader>
        <div className="my-2">
            <Button 
                onClick={handleSelectAll} 
                variant="outline" 
                size="sm"
                disabled={suggestedTools.length === 0 || isBatchCreating}
            >
                {selectedIdeas.length === suggestedTools.length ? 'Deselect All' : 'Select All'} ({selectedIdeas.length}/{suggestedTools.length})
            </Button>
        </div>
        <ScrollArea className="max-h-[50vh] p-1 pr-4">
          {suggestedTools.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No suggestions available at the moment. Try again later.</p>
          ) : (
            <div className="space-y-4 py-2">
              {suggestedTools.map((tool, index) => (
                <div key={index} className="p-4 border rounded-lg bg-card shadow-sm flex items-start gap-4">
                  <div className="flex items-center pt-1">
                    <Checkbox
                      id={`suggestion-${index}`}
                      checked={selectedIdeas.some(selected => selected.name === tool.name)}
                      onCheckedChange={() => handleToggleSelection(tool)}
                      disabled={isBatchCreating}
                    />
                  </div>
                  <Label htmlFor={`suggestion-${index}`} className="flex-grow cursor-pointer">
                    <h3 className="font-semibold text-lg text-primary">{tool.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1 mb-2">{tool.brief_description}</p>
                    <div className="mb-3">
                      <span className="text-xs font-medium text-muted-foreground mr-2">Suggested Categories:</span>
                      {tool.potential_category_names.map(catName => (
                        <Badge key={catName} variant="secondary" className="mr-1 mb-1 text-xs">{catName}</Badge>
                      ))}
                    </div>
                  </Label>
                  <Button size="sm" asChild variant="outline" className="ml-auto shrink-0" disabled={isBatchCreating}>
                    <Link href={`/admin/new?name=${encodeURIComponent(tool.name)}&description=${encodeURIComponent(tool.brief_description)}&category_names=${encodeURIComponent(tool.potential_category_names.join(','))}`}>
                      <Edit className="mr-2 h-4 w-4" /> Import &amp; Edit
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <DialogFooter className="sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isBatchCreating}>
            Close
          </Button>
          <Button 
            onClick={handleCreateSelected} 
            disabled={selectedIdeas.length === 0 || isBatchCreating}
            className="bg-primary hover:bg-primary/90"
          >
            {isBatchCreating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusSquare className="mr-2 h-4 w-4" />}
            Create Selected as Drafts ({selectedIdeas.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
