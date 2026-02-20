import { generateText, Output } from 'ai';
import { mistral } from '@ai-sdk/mistral';
import { z } from 'zod';
import { Transaction, AIAnalysisResult, MagicParseResult } from '../types';

// 1. Analyze Financials
export const analyzeFinances = async (transactions: Transaction[]): Promise<AIAnalysisResult> => {
    if (!process.env.MISTRAL_API_KEY) {
        return {
            summary: "API Key missing.",
            savingsTip: "Enable AI to see savings tips.",
            unusualSpending: []
        };
    }

    const recentTransactions = transactions
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 50);

    const prompt = `
    Analyze the following financial transactions:
    ${JSON.stringify(recentTransactions)}
    
    Provide a friendly summary, one actionable savings tip, and list any unusual spending.
  `;

    try {
        const { output } = await generateText({
            model: mistral('mistral-large-latest'),
            output: Output.object({
                schema: z.object({
                    summary: z.string(),
                    savingsTip: z.string(),
                    unusualSpending: z.array(z.string()),
                }),
            }),
            prompt: prompt,
        });

        return output as AIAnalysisResult;
    } catch (error) {
        console.error("Mistral Analysis Error:", error);
        return {
            summary: "Could not generate analysis.",
            savingsTip: "Track more data.",
            unusualSpending: []
        };
    }
};

// 2. Magic Input: Text Parsing
export const parseMagicInput = async (text: string, imageBase64?: string): Promise<MagicParseResult> => {
    if (!process.env.MISTRAL_API_KEY) {
        throw new Error("API Key missing");
    }

    try {
        const prompt = `Parse the following into financial transaction(s). Today is ${new Date().toISOString().split('T')[0]}.`;

        const messages = [
            {
                role: 'user' as const,
                content: [
                    { type: 'text' as const, text: prompt + (text ? ` Text: "${text}"` : "") },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ] as any[], // Use any[] here to allow dynamic push of mixed text/image parts
            },
        ];

        if (imageBase64) {
            messages[0].content.push({
                type: 'image',
                image: imageBase64,
            });
        }

        const { output } = await generateText({
            model: mistral('mistral-large-latest'), // Use Mistral Large or Pixtral for vision
            output: Output.object({
                schema: z.object({
                    transactions: z.array(z.object({
                        amount: z.number(),
                        date: z.string().describe("YYYY-MM-DD format"),
                        description: z.string(),
                        category: z.string().describe("Best fit category"),
                        type: z.enum(["INCOME", "EXPENSE"]),
                        notes: z.string().optional(),
                    })),
                }),
            }),
            messages: messages,
        });

        return output as unknown as MagicParseResult;

    } catch (error) {
        console.error("Mistral Magic Input Error:", error);
        throw new Error("Failed to interpret input. Please try again.");
    }
};
// 3. AI Header Mapping for CSV/Excel
export const mapFileHeaders = async (headers: string[], sampleRows: Record<string, unknown>[]): Promise<Record<string, string | null>> => {
    if (!process.env.MISTRAL_API_KEY) {
        throw new Error("API Key missing");
    }

    const prompt = `
    Identify the mapping between external CSV/Excel headers and our internal transaction schema.
    Internal fields: "date", "amount", "description", "category", "type" (INCOME/EXPENSE).
    
    Headers detected: ${JSON.stringify(headers)}
    Sample Data (first 3 rows): ${JSON.stringify(sampleRows)}
    
    Handle abbreviations (bg, tx, amt, desc, etc.) and semantic matches.
    Return the mapping as an object where keys are our internal fields and values are the external header names.
    If a field cannot be mapped, set it to null.
    `;

    try {
        const { output } = await generateText({
            model: mistral('mistral-large-latest'),
            output: Output.object({
                schema: z.object({
                    date: z.string().nullable(),
                    amount: z.string().nullable(),
                    description: z.string().nullable(),
                    category: z.string().nullable(),
                    type: z.string().nullable(),
                }),
            }),
            prompt: prompt,
        });

        return output;
    } catch (error: unknown) {
        console.error("AI Mapping Route Error:", error);
        const message = error instanceof Error ? error.message : "Failed to analyze file headers due to an unknown error.";
        throw new Error(message);
    }
};
