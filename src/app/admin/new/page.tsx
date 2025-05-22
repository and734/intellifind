
import ToolForm from '@/components/admin/ToolForm';
import { fetchCategories, createTool } from '@/lib/actions';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface AddNewToolPageProps {
  searchParams?: {
    name?: string;
    description?: string;
    category_names?: string; // Comma-separated string of category names
  };
}

export default async function AddNewToolPage({ searchParams }: AddNewToolPageProps) {
  const categories = await fetchCategories();

  const initialName = searchParams?.name ? decodeURIComponent(searchParams.name) : undefined;
  const initialDescription = searchParams?.description ? decodeURIComponent(searchParams.description) : undefined;
  const initialCategoryNamesString = searchParams?.category_names ? decodeURIComponent(searchParams.category_names) : undefined;
  const initialCategoryNames = initialCategoryNamesString ? initialCategoryNamesString.split(',') : undefined;

  return (
    <div className="space-y-6">
      <Button variant="outline" asChild className="mb-6">
        <Link href="/admin">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Admin Dashboard
        </Link>
      </Button>
      <ToolForm 
        allCategories={categories} 
        onSubmit={createTool}
        initialName={initialName}
        initialDescription={initialDescription}
        initialSuggestedCategoryNames={initialCategoryNames}
      />
    </div>
  );
}
