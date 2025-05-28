
'use client';

import Link from 'next/link'; // Import useMemo
import { Button } from '@/components/ui/button';
import { PlusCircle, ListChecks, Sparkles, Loader2, CheckSquare, Square } from 'lucide-react';
import { fetchAllToolsForAdmin, getNewToolIdeasAction, batchCreateDraftToolsFromSuggestions, fetchCategories } from '@/lib/actions';
import AdminToolTable from '@/components/admin/AdminToolTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Tool, SuggestedToolIdea, BatchCreateResponse, Category } from '@/types'; // Import Category
import ToolSuggestionDialog from '@/components/admin/ToolSuggestionDialog';
import { useEffect, useState, useTransition } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'; // Import Select components
import { useToast } from '@/hooks/use-toast';

export default function AdminDashboardPage() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [filterPricingModel, setFilterPricingModel] = useState<string>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All'); // State for category filter
  const [isLoadingTools, setIsLoadingTools] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]); // State for categories

  const [suggestedToolIdeas, setSuggestedToolIdeas] = useState<SuggestedToolIdea[]>([]);
  const [isSuggestionsDialogOpen, setIsSuggestionsDialogOpen] = useState(false);
  const [isLoadingSuggestions, startSuggestionTransition] = useTransition();
  const [isBatchCreating, startBatchCreateTransition] = useTransition();
  
  const { toast } = useToast();

  const loadTools = async () => {
    setIsLoadingTools(true);
    try {
      const fetchedTools = await fetchAllToolsForAdmin();
      setTools(fetchedTools);
    } catch (error) {
      console.error("Failed to fetch admin tools:", error);
      toast({ title: "Error", description: "Failed to load tools.", variant: "destructive" });
    } finally {
      setIsLoadingTools(false);
    }
  };

  const loadCategories = async () => {
    try {
      const fetchedCategories = await fetchCategories();
      setCategories(fetchedCategories);
    } catch (error) {
      console.error("Failed to fetch categories:", error);
      toast({ title: "Error", description: "Failed to load categories.", variant: "destructive" });
    }
  };

  useEffect(() => {
    loadTools();
    loadCategories(); // Fetch categories on initial mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Fetch tools on initial mount


  const handleFetchToolIdeas = async () => {
    startSuggestionTransition(async () => {
      try {
        const ideas = await getNewToolIdeasAction(5);
        setSuggestedToolIdeas(ideas);
        setIsSuggestionsDialogOpen(true);
      } catch (error) {
        console.error("Failed to fetch tool ideas:", error);
        toast({
          title: "Error Fetching Ideas",
          description: "Could not retrieve AI-generated tool ideas. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const handleBatchCreateTools = async (selectedIdeas: SuggestedToolIdea[]) => {
    if (selectedIdeas.length === 0) {
      toast({ title: "No Tools Selected", description: "Please select at least one tool idea to create as a draft.", variant: "default" });
      return;
    }
    startBatchCreateTransition(async () => {
      try {
        const result: BatchCreateResponse = await batchCreateDraftToolsFromSuggestions(selectedIdeas);
        toast({
          title: "Batch Creation Complete",
          description: `${result.successCount} draft tool(s) created. ${result.errorCount > 0 ? `${result.errorCount} failed.` : ''}`,
        });
        setIsSuggestionsDialogOpen(false); // Close dialog after creation
        await loadTools(); // Refresh the tools list
      } catch (error) {
        console.error("Failed to batch create tool drafts:", error);
        toast({
          title: "Batch Creation Error",
          description: "Could not create draft tools. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const handlePrintWebsites = () => {
    let filteredTools = tools;
    if (filterPricingModel !== 'All') {
      filteredTools = tools.filter(tool => tool.pricing_model === filterPricingModel);
    }

    if (filterCategory !== 'All') {
      filteredTools = filteredTools.filter(tool => tool.categories.some(cat => cat.id.toString() === filterCategory));
    }

    const websiteList = filteredTools
      .map(tool => tool.website_url)
      .filter(url => url && url.startsWith('http')) // Only include valid URLs
      .join('\\n'); // Use \\n for line breaks in the text content

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<pre>${websiteList}</pre>`);
      printWindow.document.close();
    }
  };
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage AI tools and categories.</p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={handleFetchToolIdeas} disabled={isLoadingSuggestions || isBatchCreating} variant="outline" className="bg-accent text-accent-foreground hover:bg-accent/90">
            {isLoadingSuggestions ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
            Suggest Tool Ideas
          </Button>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/admin/new">
              <PlusCircle className="mr-2 h-5 w-5" /> Add New Tool
            </Link>
          </Button>
          <Select value={filterPricingModel} onValueChange={setFilterPricingModel}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Filter by Pricing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Pricing</SelectItem>
              <SelectItem value="Free">Free</SelectItem>
              <SelectItem value="Freemium">Freemium</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Filter by Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Categories</SelectItem>
              {categories.map(category => (
                <SelectItem key={category.id} value={category.id.toString()}>{category.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handlePrintWebsites} variant="outline">
             Print Websites List
          </Button>
        </div>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl flex items-center">
            <ListChecks className="mr-2 h-6 w-6 text-primary" />
            Manage Tools
          </CardTitle>
          <CardDescription>View, edit, and publish AI tools in the directory.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingTools ? <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <AdminToolTable tools={tools} />}
        </CardContent>
      </Card>
      
      <ToolSuggestionDialog
        isOpen={isSuggestionsDialogOpen}
        onOpenChange={setIsSuggestionsDialogOpen}
        suggestedTools={suggestedToolIdeas}
        onBatchCreate={handleBatchCreateTools}
        isBatchCreating={isBatchCreating}
      />
    </div>
  );
}
