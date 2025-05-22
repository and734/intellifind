
export interface Category {
  id: number;
  name: string;
  type: 'AI_TECHNOLOGY' | 'TASK_PURPOSE' | 'INDUSTRY';
  description?: string;
}

export interface Tool {
  id: number;
  name: string;
  website_url: string;
  brief_description: string;
  detailed_description?: string;
  pricing_model: 'Free' | 'Freemium' | 'Paid' | 'Open Source' | 'Free Trial';
  platform?: string;
  logo_url: string; 
  date_added: string; 
  last_updated: string; 
  is_published: boolean;
  categories: Category[];
}

export type ToolFormDataCore = {
  name: string;
  website_url: string; // Can be empty string as per Zod schema: .url().or(z.literal(''))
  brief_description: string;
  detailed_description?: string;
  pricing_model: 'Free' | 'Freemium' | 'Paid' | 'Open Source' | 'Free Trial';
  platform?: string;
  logo_url: string; // Can be empty string as per Zod schema
  category_ids: number[];
};

export type NewToolFormData = ToolFormDataCore;

export type EditToolFormData = ToolFormDataCore & { id: number };

// For AI category suggestion for a specific tool
export interface AISuggestionRequest {
  toolName: string;
  toolDescription: string;
}

export interface AISuggestionResponse {
  suggestedCategories: string[];
}

// For AI suggesting new tool ideas
export interface SuggestedToolIdea {
  name: string;
  brief_description: string;
  potential_category_names: string[];
}

export interface AISuggestNewToolIdeasInput {
  existingCategoryNames: string[]; // To help AI ground suggestions
  count?: number; // Number of ideas to generate
}

export interface AISuggestNewToolIdeasResponse {
  suggestions: SuggestedToolIdea[];
}

export interface BatchCreateResponse {
  successCount: number;
  errorCount: number;
}
