import { NextResponse } from 'next/server';
import { insertUsageRecord } from '@/lib/queries';

// Provider pricing per 1M tokens (input / output)
const PRICING: Record<string, { input: number; output: number }> = {
  'anthropic/claude-sonnet-4': { input: 3.00, output: 15.00 },
  'openai/gpt-5.2': { input: 2.50, output: 10.00 },
  'google/gemini-2.5-pro': { input: 1.25, output: 10.00 },
  'deepseek-v4-flash': { input: 0.14, output: 0.28 },
  'deepseek-v4-pro': { input: 1.74, output: 3.48 },
  'kimi-k2.6': { input: 0.50, output: 2.80 },
  'kimi-k2.7-turbo': { input: 0.55, output: 2.80 },
  'glm-5.1': { input: 1.00, output: 3.20 },
  'glm-4.7': { input: 0.60, output: 2.20 },
  'minimax-text-01': { input: 0.50, output: 1.00 },
};

function calculateCost(model: string, promptTokens: number, completionTokens: number): number {
  const pricing = PRICING[model];
  if (!pricing) return 0;
  
  const inputCost = (promptTokens / 1_000_000) * pricing.input;
  const outputCost = (completionTokens / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.provider || !body.model || !body.usage) {
      return NextResponse.json(
        { error: 'Missing required fields: provider, model, usage' },
        { status: 400 }
      );
    }
    
    const { provider, model, usage, request_id, status = 'success' } = body;
    
    // Extract token counts from usage object (OpenAI-compatible format)
    const promptTokens = usage.prompt_tokens || 0;
    const completionTokens = usage.completion_tokens || 0;
    const totalTokens = usage.total_tokens || (promptTokens + completionTokens);
    const cachedTokens = usage.cached_tokens || 0;
    const reasoningTokens = usage.reasoning_tokens || usage.completion_tokens_details?.reasoning_tokens || 0;
    
    // Calculate cost if not provided
    const costUsd = body.cost_usd !== undefined 
      ? body.cost_usd 
      : calculateCost(model, promptTokens, completionTokens);
    
    const record = {
      provider,
      model,
      timestamp: body.timestamp || new Date().toISOString(),
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      cached_tokens: cachedTokens,
      reasoning_tokens: reasoningTokens,
      cost_usd: costUsd,
      request_id: request_id || null,
      status,
    };
    
    const id = await insertUsageRecord(record);
    
    return NextResponse.json({ 
      success: true, 
      id,
      calculated_cost: costUsd,
    });
  } catch (error) {
    console.error('Usage logging error:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

// Also support GET for testing
export async function GET() {
  return NextResponse.json({
    message: 'Usage logging endpoint',
    format: {
      provider: 'string (openrouter|deepseek|kimi|glm|minimax)',
      model: 'string',
      usage: {
        prompt_tokens: 'number',
        completion_tokens: 'number',
        total_tokens: 'number (optional)',
        cached_tokens: 'number (optional)',
        reasoning_tokens: 'number (optional)',
      },
      cost_usd: 'number (optional, will auto-calculate)',
      request_id: 'string (optional)',
      status: 'string (optional, default: success)',
    }
  });
}