
'use server';

import { categories as mockCategories, tools as mockTools } from './mock-data';
import type { Category, Tool, NewToolFormData, AISuggestionRequest, SuggestedToolIdea, AISuggestNewToolIdeasInput } from '@/types';
import { suggestCategories as suggestCategoriesAI } from '@/ai/flows/suggest-categories';
import { suggestNewToolIdeas as suggestNewToolIdeasAI } from '@/ai/flows/suggest-new-tool-ideas';
import { revalidatePath } from 'next/cache';
import axios from 'axios';
import * as cheerio from 'cheerio';
// URL is globally available in Node.js and modern browsers, no specific import needed for 'url' module here for Next.js server actions.

// Simulate database interactions with latency
const simulateDBDelay = (delay = 500) => new Promise(resolve => setTimeout(resolve, delay));

async function scrapeLogoUrl(pageUrl: string): Promise<string | null> {
  try {
    const { data: htmlContent } = await axios.get(pageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 7000, // 7 second timeout
    });

    const $ = cheerio.load(htmlContent);
    let logoSrc: string | undefined | null = null;

    const selectors = [
      // High relevance
      'meta[property="og:logo"]', // Open Graph logo
      'meta[itemprop="logo"]', // Schema.org logo
      'img[class*="logo" i]',
      'img[alt*="logo" i]',
      'img[src*="logo." i]',
      'img[id*="logo" i]',
      // Header images
      'header img[src]',
      'header svg[aria-label*="logo" i]', // SVG logos
      // Favicons as fallback (lower relevance)
      'link[rel="apple-touch-icon"]',
      'link[rel="apple-touch-icon-precomposed"]',
      'link[rel="icon"]',
      'link[rel="shortcut icon"]',
      // General meta images if specific logo ones are not found
      'meta[property="og:image"]',
      'meta[name="twitter:image"]',
    ];

    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length) {
        if (element.is('img') || element.is('svg')) {
          logoSrc = element.attr('src');
        } else if (element.is('link')) {
          logoSrc = element.attr('href');
        } else if (element.is('meta')) {
          logoSrc = element.attr('content');
        }
        if (logoSrc) break;
      }
    }

    if (logoSrc) {
      try {
        // Resolve relative URLs using the page's URL as the base
        const absoluteUrl = new URL(logoSrc, pageUrl).href;
        // Basic validation: ensure it's likely an image URL
        if (/\.(jpeg|jpg|gif|png|svg|webp)(\?.*)?$/i.test(absoluteUrl) || absoluteUrl.startsWith('data:image')) {
            return absoluteUrl;
        } else if (logoSrc.startsWith('data:image')) { // Re-check for data URI if not caught by regex
            return logoSrc;
        }
      } catch (e) {
        // If new URL() fails, it might be a malformed URL or already a data URI
        if (logoSrc.startsWith('data:image')) {
          return logoSrc;
        }
        console.warn(`Could not resolve or validate logo URL: ${logoSrc} relative to ${pageUrl}`);
        // Fall through to return null if not a valid data URI
      }
    }
    return null;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`Axios error scraping logo from ${pageUrl}: ${error.message}`);
    } else {
      console.error(`Error scraping logo from ${pageUrl}:`, error);
    }
    return null;
  }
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

export async function createTool(formData: NewToolFormData): Promise<Tool> {
  await simulateDBDelay(200); // Reduced delay for faster form submission simulation
  
  let finalLogoUrl = formData.logo_url;
  if (!finalLogoUrl || finalLogoUrl.startsWith('https://placehold.co')) {
    console.log(`Attempting to scrape logo for: ${formData.website_url}`);
    const scrapedLogo = await scrapeLogoUrl(formData.website_url);
    if (scrapedLogo) {
      finalLogoUrl = scrapedLogo;
      console.log(`Scraped logo found: ${finalLogoUrl}`);
    } else {
      finalLogoUrl = 'https://placehold.co/100x100.png'; // Fallback to default placeholder
      console.log(`Scraping failed, using placeholder: ${finalLogoUrl}`);
    }
  }

  const newId = mockTools.length > 0 ? Math.max(...mockTools.map(t => t.id)) + 1 : 1;
  const toolCategories = mockCategories.filter(cat => formData.category_ids.includes(cat.id));
  
  const newTool: Tool = {
    id: newId,
    ...formData,
    logo_url: finalLogoUrl,
    date_added: new Date().toISOString(),
    last_updated: new Date().toISOString(),
    is_published: false,
    categories: toolCategories,
  };
  mockTools.unshift(newTool);
  
  revalidatePath('/tools');
  revalidatePath('/admin');
  return newTool;
}

export async function updateTool(id: number, formData: NewToolFormData): Promise<Tool | undefined> {
  await simulateDBDelay(200);
  const toolIndex = mockTools.findIndex(t => t.id === id);
  if (toolIndex === -1) {
    return undefined;
  }

  let finalLogoUrl = formData.logo_url;
  // Only scrape if the logo URL is empty or still the placeholder.
  // If the user explicitly changed it to something else (even another placeholder), respect that.
  if (mockTools[toolIndex].logo_url === formData.logo_url && (!finalLogoUrl || finalLogoUrl.startsWith('https://placehold.co'))) {
    console.log(`Attempting to scrape logo for update: ${formData.website_url}`);
    const scrapedLogo = await scrapeLogoUrl(formData.website_url);
    if (scrapedLogo) {
      finalLogoUrl = scrapedLogo;
      console.log(`Scraped logo found for update: ${finalLogoUrl}`);
    } else {
      // If scraping fails, keep the existing formData.logo_url (which might be the placeholder or user input)
      console.log(`Scraping failed for update, using provided or existing placeholder: ${finalLogoUrl}`);
    }
  }


  const toolCategories = mockCategories.filter(cat => formData.category_ids.includes(cat.id));
  const updatedTool: Tool = {
    ...mockTools[toolIndex],
    ...formData,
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
  await simulateDBDelay(500);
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
  await simulateDBDelay(100); // Shorter delay for AI, longer for "DB"
  try {
    // Fetch current category names to pass to the AI
    const currentCategories = await fetchCategories();
    const existingCategoryNames = currentCategories.map(cat => cat.name);

    const input: AISuggestNewToolIdeasInput = { existingCategoryNames, count };
    const result = await suggestNewToolIdeasAI(input);
    return result.suggestions;
  } catch (error) {
    console.error("Error fetching AI new tool ideas:", error);
    // Fallback to a few generic ideas if AI fails
    return [
      { name: "AI Idea Fetch Failed: RecoveryBot", brief_description: "A tool to help recover from AI errors.", potential_category_names: ["Utilities"] },
      { name: "AI Idea Fetch Failed: ManualEntry Helper", brief_description: "Assists in manual data entry tasks.", potential_category_names: ["Productivity"] },
    ];
  }
}
