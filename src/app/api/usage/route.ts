import { NextResponse } from 'next/server';
import { insertUsageRecord, getUsageRecords, getDailyAggregations, getProviderStats, getModelStats, getProviderConfigs, getTotalStats, updateProviderConfig } from '@/lib/queries';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  
  try {
    switch (type) {
      case 'records':
        return NextResponse.json({
          data: await getUsageRecords({
            provider: searchParams.get('provider') || undefined,
            startDate: searchParams.get('startDate') || undefined,
            endDate: searchParams.get('endDate') || undefined,
            limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined,
            offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined,
          })
        });
        
      case 'daily':
        return NextResponse.json({
          data: await getDailyAggregations({
            provider: searchParams.get('provider') || undefined,
            startDate: searchParams.get('startDate') || undefined,
            endDate: searchParams.get('endDate') || undefined,
          })
        });
        
      case 'providers':
        return NextResponse.json({ data: await getProviderStats() });
        
      case 'models':
        return NextResponse.json({
          data: await getModelStats(searchParams.get('provider') || undefined)
        });
        
      case 'configs':
        return NextResponse.json({ data: await getProviderConfigs() });
        
      case 'total':
        return NextResponse.json({ data: await getTotalStats() });
        
      default:
        // Fetch credit info from providers
        const configs = await getProviderConfigs();
        const credits = [];
        
        for (const config of configs) {
          if (!config.api_key || !config.is_active) {
            credits.push({ provider: config.id, status: 'no_key' });
            continue;
          }
          
          try {
            // DeepSeek balance
            if (config.id === 'deepseek') {
              const res = await fetch('https://api.deepseek.com/user/balance', {
                headers: { Authorization: `Bearer ${config.api_key}` },
              });
              if (res.ok) {
                const data = await res.json();
                const info = data.balance_infos?.[0];
                credits.push({
                  provider: config.id,
                  balance: info?.total_balance,
                  currency: info?.currency,
                  status: 'active',
                });
              } else {
                credits.push({ provider: config.id, status: 'error' });
              }
            }
            // OpenRouter credits
            else if (config.id === 'openrouter') {
              const res = await fetch('https://openrouter.ai/api/v1/credits', {
                headers: { Authorization: `Bearer ${config.api_key}` },
              });
              if (res.ok) {
                const data = await res.json();
                credits.push({
                  provider: config.id,
                  total_credits: data.data?.total_credits,
                  total_usage: data.data?.total_usage,
                  remaining: (data.data?.total_credits || 0) - (data.data?.total_usage || 0),
                  status: 'active',
                });
              } else {
                credits.push({ provider: config.id, status: 'error' });
              }
            }
            // GLM - key valid but no balance endpoint
            else if (config.id === 'glm') {
              credits.push({ provider: config.id, status: 'no_balance_endpoint' });
            }
            // Kimi - key invalid
            else if (config.id === 'kimi') {
              credits.push({ provider: config.id, status: 'invalid_key' });
            }
            // MiniMax - no key
            else if (config.id === 'minimax') {
              credits.push({ provider: config.id, status: 'no_key' });
            }
            else {
              credits.push({ provider: config.id, status: 'unknown' });
            }
          } catch {
            credits.push({ provider: config.id, status: 'error' });
          }
        }
        
        return NextResponse.json({
          total: await getTotalStats(),
          providers: await getProviderStats(),
          models: await getModelStats(),
          recent: await getUsageRecords({ limit: 10 }),
          credits,
        });
    }
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    if (body.type === 'record') {
      const id = await insertUsageRecord(body.data);
      return NextResponse.json({ success: true, id });
    }
    
    if (body.type === 'config') {
      await updateProviderConfig(body.id, body.updates);
      return NextResponse.json({ success: true });
    }
    
    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
