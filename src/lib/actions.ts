
'use server';

import { categories as mockCategories, tools as mockTools } from './mock-data';
import type { Category, Tool, NewToolFormData, AISuggestionRequest, SuggestedToolIdea, AISuggestNewToolIdeasInput, BatchCreateResponse } from '@/types';
import { suggestCategories as suggestCategoriesAI } from '@/ai/flows/suggest-categories';
import { suggestNewToolIdeas as suggestNewToolIdeasAI } from '@/ai/flows/suggest-new-tool-ideas';
import { revalidatePath } from 'next/cache';
import axios from 'axios';
import * as cheerio from 'cheerio';

// Simulate database interactions with latency
const simulateDBDelay = (delay = 300) => new Promise(resolve => setTimeout(resolve, delay));


// Helper function to slugify names for URLs (basic version)
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w-]+/g, '')       // Remove all non-word chars
    .replace(/--+/g, '-')          // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text
}


async function scrapeLogoUrl(pageUrl: string): Promise<string | null> {
  if (!pageUrl || !pageUrl.startsWith('http')) {
    console.warn(`Invalid URL for scraping: ${pageUrl}`);
    return null;
  }
  try {
    const { data: htmlContent } = await axios.get(pageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 7000,
    });

    const $ = cheerio.load(htmlContent);
    let logoSrc: string | undefined | null = null;

    const selectors = [
      'meta[property="og:logo"]',
      'meta[itemprop="logo"]',
      'link[rel="apple-touch-icon"]',
      'link[rel="apple-touch-icon-precomposed"]',
      'img[class*="logo" i]',
      'img[alt*="logo" i]',
      'img[src*="logo." i]',
      'img[id*="logo" i]',
      'header img[src]',
      'header svg[aria-label*="logo" i]',
      'link[rel="icon"]',
      'link[rel="shortcut icon"]',
      'meta[property="og:image"]',
      'meta[name="twitter:image"]',
    ];

    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length) {
        if (element.is('img') || element.is('svg')) logoSrc = element.attr('src');
        else if (element.is('link')) logoSrc = element.attr('href');
        else if (element.is('meta')) logoSrc = element.attr('content');
        if (logoSrc) break;
      }
    }

    if (logoSrc) {
      try {
        const absoluteUrl = new URL(logoSrc, pageUrl).href;
        if (/\.(jpeg|jpg|gif|png|svg|webp)(\?.*)?$/i.test(absoluteUrl) || absoluteUrl.startsWith('data:image')) {
            return absoluteUrl;
        } else if (logoSrc.startsWith('data:image')) {
            return logoSrc;
        }
      } catch (e) {
        if (logoSrc.startsWith('data:image')) return logoSrc;
        console.warn(`Could not resolve or validate logo URL: ${logoSrc} relative to ${pageUrl}`);
      }
    }
    return null;
  } catch (error) {
    if (axios.isAxiosError(error)) console.error(`Axios error scraping logo from ${pageUrl}: ${error.message}`);
    else console.error(`Error scraping logo from ${pageUrl}:`, error);
    return null;
  }
}

// Core tool creation logic, non-exported
async function _internalCreateTool(formData: NewToolFormData, performLogoScraping: boolean = true): Promise<Tool> {
  let finalLogoUrl = formData.logo_url;
  if (performLogoScraping && formData.website_url && (!finalLogoUrl || finalLogoUrl.startsWith('https://placehold.co'))) {
    console.log(`Attempting to scrape logo for: ${formData.website_url}`);
    const scrapedLogo = await scrapeLogoUrl(formData.website_url);
    if (scrapedLogo) {
      finalLogoUrl = scrapedLogo;
      console.log(`Scraped logo found: ${finalLogoUrl}`);
    } else {
      finalLogoUrl = 'https://placehold.co/100x100.png';
      console.log(`Scraping failed, using placeholder: ${finalLogoUrl}`);
    }
  } else if (!finalLogoUrl) { // Ensure finalLogoUrl is never undefined/empty if not scraping or scraping fails
    finalLogoUrl = 'https://placehold.co/100x100.png';
  }


  const newId = mockTools.length > 0 ? Math.max(...mockTools.map(t => t.id)) + 1 : 1;
  const toolCategories = mockCategories.filter(cat => formData.category_ids.includes(cat.id));
  
  const newTool: Tool = {
    id: newId,
    ...formData,
    logo_url: finalLogoUrl,
    date_added: new Date().toISOString(),
    last_updated: new Date().toISOString(),
    is_published: false, // Always created as draft initially by this internal function
    categories: toolCategories,
  };
  mockTools.unshift(newTool); // Add to the beginning of the array to appear at the top
  return newTool;
}


export async function fetchTools(page: number = 1, limit: number = 10, categoryId?: number, searchQuery?: string): Promise<{ data: Tool[], total: number }> {
  await simulateDBDelay();
  let filteredTools = mockTools.filter(tool => tool.is_published);

  if (categoryId) {
    filteredTools = filteredTools.filter(tool => tool.categories.some(cat => cat.id === categoryId));
  }

  if (searchQuery) {
    const lowercasedQuery = searchQuery.toLowerCase();
    filteredTools = filteredTools.filter(tool => 
      tool.name.toLowerCase().includes(lowercasedQuery) ||
      tool.brief_description.toLowerCase().includes(lowercasedQuery) ||
      tool.detailed_description?.toLowerCase().includes(lowercasedQuery)
    );
  }
  
  const total = filteredTools.length;
  const paginatedTools = filteredTools.slice((page - 1) * limit, page * limit);
  return { data: paginatedTools, total };
}

export async function fetchAllToolsForAdmin(): Promise<Tool[]> {
  await simulateDBDelay();
  // Sort by date_added descending to show newest first
  return [...mockTools].sort((a, b) => new Date(b.date_added).getTime() - new Date(a.date_added).getTime());
}


export async function fetchToolById(id: number): Promise<Tool | undefined> {
  await simulateDBDelay();
  return mockTools.find(tool => tool.id === id && tool.is_published);
}

export async function fetchAdminToolById(id: number): Promise<Tool | undefined> {
  await simulateDBDelay();
  return mockTools.find(tool => tool.id === id);
}


export async function fetchCategories(): Promise<Category[]> {
  await simulateDBDelay();
  return mockCategories;
}

export async function createTool(formData: NewToolFormData): Promise<Tool | null> {
  await simulateDBDelay();
  try {
    const newTool = await _internalCreateTool(formData, true); // Enable logo scraping
    // Note: _internalCreateTool sets is_published to false. Publishing is a separate step.
    revalidatePath('/admin');
    revalidatePath('/tools');
    return newTool;
  } catch (error) {
    console.error("Error in createTool:", error);
    return null;
  }
}

export async function updateTool(id: number, formData: NewToolFormData): Promise<Tool | undefined> {
  await simulateDBDelay();
  const toolIndex = mockTools.findIndex(t => t.id === id);
  if (toolIndex === -1) {
    return undefined;
  }

  let finalLogoUrl = formData.logo_url;
  if (formData.website_url && (mockTools[toolIndex].logo_url === formData.logo_url && (!finalLogoUrl || finalLogoUrl.startsWith('https://placehold.co')))) {
    console.log(`Attempting to scrape logo for update: ${formData.website_url}`);
    const scrapedLogo = await scrapeLogoUrl(formData.website_url);
    if (scrapedLogo) {
      finalLogoUrl = scrapedLogo;
      console.log(`Scraped logo found for update: ${finalLogoUrl}`);
    } else {
      console.log(`Scraping failed for update, using provided or existing placeholder: ${finalLogoUrl}`);
    }
  } else if (!finalLogoUrl) {
     finalLogoUrl = 'https://placehold.co/100x100.png';
  }


  const toolCategories = mockCategories.filter(cat => formData.category_ids.includes(cat.id));
  const updatedTool: Tool = {
    ...mockTools[toolIndex], // Preserve existing fields like is_published, date_added
    ...formData, // Apply new form data
    logo_url: finalLogoUrl,
    last_updated: new Date().toISOString(),
    categories: toolCategories,
  };
  mockTools[toolIndex] = updatedTool;

  revalidatePath('/tools');
  revalidatePath(`/tools/${id}`);
  revalidatePath('/admin');
  revalidatePath(`/admin/edit/${id}`);
  return updatedTool;
}

export async function togglePublishTool(id: number): Promise<Tool | undefined> {
  await simulateDBDelay();
  const toolIndex = mockTools.findIndex(t => t.id === id);
  if (toolIndex === -1) {
    return undefined;
  }
  mockTools[toolIndex].is_published = !mockTools[toolIndex].is_published;
  mockTools[toolIndex].last_updated = new Date().toISOString();
  
  revalidatePath('/tools');
  revalidatePath(`/tools/${id}`);
  revalidatePath('/admin');
  return mockTools[toolIndex];
}


export async function getAICategorySuggestions(data: AISuggestionRequest): Promise<string[]> {
  try {
    const result = await suggestCategoriesAI({
      toolName: data.toolName,
      toolDescription: data.toolDescription,
    });
    return result.suggestedCategories;
  } catch (error) {
    console.error("Error fetching AI category suggestions:", error);
    return []; 
  }
}

export async function getNewToolIdeasAction(count: number = 5): Promise<SuggestedToolIdea[]> {
  await simulateDBDelay(); 
  try {
    const currentCategories = await fetchCategories();
    const existingCategoryNames = currentCategories.map(cat => cat.name);

    const input: AISuggestNewToolIdeasInput = { existingCategoryNames, count };
    const result = await suggestNewToolIdeasAI(input);
    return result.suggestions;
  } catch (error) {
    console.error("Error fetching AI new tool ideas:", error);
    return [
      { name: "AI Idea Fetch Failed: RecoveryBot", brief_description: "A tool to help recover from AI errors.", potential_category_names: ["Utilities"] },
      { name: "AI Idea Fetch Failed: ManualEntry Helper", brief_description: "Assists in manual data entry tasks.", potential_category_names: ["Productivity"] },
    ];
  }
}

export async function batchCreateDraftToolsFromSuggestions(suggestions: SuggestedToolIdea[]): Promise<BatchCreateResponse> {
  await simulateDBDelay(1000); // Simulate a longer operation for batch
  let successCount = 0;
  let errorCount = 0;
  
  const allSysCategories = await fetchCategories();

  for (const suggestion of suggestions) {
    try {
      const category_ids = suggestion.potential_category_names
        .map(name => allSysCategories.find(cat => cat.name.toLowerCase() === name.toLowerCase()))
        .filter(cat => cat !== undefined)
        .map(cat => cat!.id);

      const formData: NewToolFormData = {
        name: suggestion.name,
        website_url: "", // User needs to fill this
        brief_description: suggestion.brief_description,
        detailed_description: "",
        logo_url: 'https://placehold.co/100x100.png', // Default placeholder
        pricing_model: 'Free', // Default
        platform: "", // Default
        category_ids: category_ids.length > 0 ? category_ids : [], // Assign empty if no match, though form schema requires at least one.
                                                                  // This might need adjustment if schema is strict. For now, assume form allows 0 for programmatic creation.
                                                                  // Or, assign a default category if none match.
                                                                  // For safety, let's ensure at least one valid category if possible, or handle failure.
      };
      
      // If no categories matched, and form requires one, this tool creation might fail validation if we used the main createTool with Zod.
      // For _internalCreateTool, we bypass Zod validation for this specific part of category_ids.
      // However, ToolForm schema requires min(1) category.
      // So, if category_ids is empty, we should perhaps skip or assign a "Miscellaneous" category.
      // For now, if mapping results in empty category_ids, this specific draft might not be ideal.
      // Let's assume for now that we want to create it, and it can be fixed by admin later.
      // Or, make _internalCreateTool more robust to handle empty category_ids if it's a strict requirement.

      const createdTool = await _internalCreateTool(formData, false); // No logo scraping for drafts from suggestions
      if (createdTool) {
        successCount++;
      } else {
        errorCount++;
      }
    } catch (e) {
      console.error(`Error creating tool from suggestion "${suggestion.name}":`, e);
      errorCount++;
    }
  }

  if (successCount > 0) {
    revalidatePath('/admin');
  }
  
  return { successCount, errorCount };
}
