
'use server';
/**
 * @fileOverview An AI agent for generating new AI tool ideas.
 *
 * - suggestNewToolIdeas - A function that generates plausible new AI tool ideas.
 * - AISuggestNewToolIdeasInput - The input type for the suggestNewToolIdeas function.
 * - AISuggestNewToolIdeasResponse - The return type for the suggestNewToolIdeas function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { AISuggestNewToolIdeasInput, AISuggestNewToolIdeasResponse, SuggestedToolIdea } from '@/types';

const SuggestedToolIdeaSchema = z.object({
  name: z.string().describe('A unique and catchy name for the AI tool.'),
  brief_description: z.string().describe('A brief 1-2 sentence description suitable for a directory listing.'),
  potential_category_names: z.array(z.string()).describe('A list of 2-3 relevant category names for this tool.'),
});

const AISuggestNewToolIdeasInputSchema = z.object({
  existingCategoryNames: z.array(z.string()).describe('A list of existing category names to help ground suggestions and ensure relevance. The AI should try to use these or suggest new ones if truly novel.'),
  count: z.number().optional().default(5).describe('The number of new tool ideas to generate.'),
});

const AISuggestNewToolIdeasOutputSchema = z.object({
  suggestions: z.array(SuggestedToolIdeaSchema).describe('An array of generated AI tool ideas.'),
});


export async function suggestNewToolIdeas(input: AISuggestNewToolIdeasInput): Promise<AISuggestNewToolIdeasResponse> {
  return suggestNewToolIdeasFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestNewToolIdeasPrompt',
  input: {schema: AISuggestNewToolIdeasInputSchema},
  output: {schema: AISuggestNewToolIdeasOutputSchema},
  prompt: `You are an AI assistant that helps an administrator populate an AI tool directory.
Your goal is to generate {{count}} novel and plausible AI tool ideas.
These ideas should be suitable for a directory that categorizes AI tools.

Consider current AI trends and the following existing categories in the directory:
{{#each existingCategoryNames}}
- {{{this}}}
{{/each}}

For each tool idea, you must provide:
1.  A unique and catchy 'name'.
2.  A 'brief_description' (1-2 sentences) that clearly explains what the tool does.
3.  A list of 2-3 'potential_category_names'. Try to use names from the existing category list provided above. If the tool concept is genuinely new and doesn't fit existing categories, you can suggest new category names.

Generate {{count}} tool ideas.
`,
});

const suggestNewToolIdeasFlow = ai.defineFlow(
  {
    name: 'suggestNewToolIdeasFlow',
    inputSchema: AISuggestNewToolIdeasInputSchema,
    outputSchema: AISuggestNewToolIdeasOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
