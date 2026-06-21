import { NextResponse } from 'next/server';
import { getProviderConfigs } from '@/lib/queries';

// Provider-specific usage fetching implementations
async function fetchOpenRouterUsage(apiKey: string) {
  // OpenRouter doesn't have a dedicated usage endpoint, but returns usage in every response
  // This would need to be tracked via middleware or webhook
  return { message: 'OpenRouter usage is tracked per-request via the /api/log endpoint' };
}

async function fetchDeepSeekUsage(apiKey: string) {
  try {
    const res = await fetch('https://api.deepseek.com/user/balance', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    return { error: (error as Error).message };
  }
}

async function fetchKimiUsage(apiKey: string) {
  try {
    // Moonshot/Kimi API - try different endpoints
    const endpoints = [
      'https://api.moonshot.cn/v1/models',
      'https://api.moonshot.ai/v1/models',
    ];
    
    for (const endpoint of endpoints) {
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        return { 
          message: 'Kimi API key is valid', 
          endpoint_used: endpoint,
          models_available: data.data?.length || 0,
          models: data.data?.slice(0, 5).map((m: any) => m.id) || []
        };
      }
    }
    
    return { error: 'Invalid Authentication - key may be expired or revoked' };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

async function fetchGLMUsage(apiKey: string) {
  try {
    // GLM/Z.ai uses the open.bigmodel.cn endpoint (not the coding endpoint)
    const res = await fetch('https://open.bigmodel.cn/api/paas/v4/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { 
      message: 'GLM API key is valid', 
      models_available: data.data?.length || 0,
      models: data.data?.slice(0, 5).map((m: any) => m.id) || []
    };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

async function fetchMiniMaxUsage(apiKey: string) {
  try {
    // MiniMax API - check account info
    const res = await fetch('https://api.minimax.chat/v1/user/info', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    return { error: (error as Error).message };
  }
}

const fetchers: Record<string, (apiKey: string) => Promise<any>> = {
  openrouter: fetchOpenRouterUsage,
  deepseek: fetchDeepSeekUsage,
  kimi: fetchKimiUsage,
  glm: fetchGLMUsage,
  minimax: fetchMiniMaxUsage,
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const provider = searchParams.get('provider');
  
  try {
    const configs = await getProviderConfigs();
    
    if (provider) {
      // Fetch specific provider
      const config = configs.find(c => c.id === provider);
      if (!config) {
        return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
      }
      if (!config.api_key) {
        return NextResponse.json({ error: 'API key not configured' }, { status: 400 });
      }
      
      const fetcher = fetchers[provider];
      if (!fetcher) {
        return NextResponse.json({ error: 'No fetcher available for this provider' }, { status: 400 });
      }
      
      const data = await fetcher(config.api_key);
      return NextResponse.json({ provider, data });
    }
    
    // Fetch all providers
    const results = await Promise.all(
      configs
        .filter(c => c.is_active && c.api_key)
        .map(async (config) => {
          const fetcher = fetchers[config.id];
          if (!fetcher) return { provider: config.id, error: 'No fetcher' };
          
          try {
            const data = await fetcher(config.api_key!);
            return { provider: config.id, data };
          } catch (error) {
            return { provider: config.id, error: (error as Error).message };
          }
        })
    );
    
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
