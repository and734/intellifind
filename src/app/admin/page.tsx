
'use client'; // This page now manages client-side state for the dialog

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PlusCircle, ListChecks, Sparkles, Loader2 } from 'lucide-react';
import { fetchAllToolsForAdmin, getNewToolIdeasAction } from '@/lib/actions'; // Updated import
import AdminToolTable from '@/components/admin/AdminToolTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Tool, SuggestedToolIdea } from '@/types'; // Updated import
import ToolSuggestionDialog from '@/components/admin/ToolSuggestionDialog'; // New import
import { useEffect, useState, useTransition } from 'react';
import { useToast } from '@/hooks/use-toast';


// This part remains a Server Component to fetch initial tools
async function InitialAdminDataFetcher() {
  const tools = await fetchAllToolsForAdmin();
  return <AdminToolTable tools={tools} />;
}


export default function AdminDashboardPage() {
  const [tools, setTools] = useState<Tool[]>([]); // To store tools after initial load or updates
  const [isLoadingTools, setIsLoadingTools] = useState(true);

  const [suggestedToolIdeas, setSuggestedToolIdeas] = useState<SuggestedToolIdea[]>([]);
  const [isSuggestionsDialogOpen, setIsSuggestionsDialogOpen] = useState(false);
  const [isLoadingSuggestions, startSuggestionTransition] = useTransition();
  
  const { toast } = useToast();

  useEffect(() => {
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
    loadTools();
  }, [toast]);


  const handleFetchToolIdeas = async () => {
    startSuggestionTransition(async () => {
      try {
        const ideas = await getNewToolIdeasAction(5); // Fetch 5 ideas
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage AI tools and categories.</p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={handleFetchToolIdeas} disabled={isLoadingSuggestions} variant="outline" className="bg-accent text-accent-foreground hover:bg-accent/90">
            {isLoadingSuggestions ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
            Suggest Tool Ideas
          </Button>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/admin/new">
              <PlusCircle className="mr-2 h-5 w-5" /> Add New Tool
            </Link>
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
      />
    </div>
  );
}
