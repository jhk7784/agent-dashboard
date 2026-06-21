import { getDb } from './db';

export interface UsageRecord {
  id: string;
  provider: string;
  model: string;
  timestamp: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cached_tokens: number;
  reasoning_tokens: number;
  cost_usd: number;
  request_id: string | null;
  status: string;
}

export interface DailyAggregation {
  date: string;
  provider: string;
  model: string;
  total_requests: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  total_cost_usd: number;
}

export interface ProviderConfig {
  id: string;
  name: string;
  api_key: string | null;
  base_url: string | null;
  is_active: boolean;
}

export async function insertUsageRecord(record: Omit<UsageRecord, 'id' | 'created_at'>) {
  const db = await getDb();
  const id = `${record.provider}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  
  await db.run(`
    INSERT INTO usage_records 
    (id, provider, model, timestamp, prompt_tokens, completion_tokens, total_tokens, 
     cached_tokens, reasoning_tokens, cost_usd, request_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id,
    record.provider,
    record.model,
    record.timestamp,
    record.prompt_tokens,
    record.completion_tokens,
    record.total_tokens,
    record.cached_tokens || 0,
    record.reasoning_tokens || 0,
    record.cost_usd,
    record.request_id || null,
    record.status
  ]);
  
  return id;
}

export async function getUsageRecords(options: {
  provider?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const db = await getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  
  if (options.provider) {
    conditions.push('provider = ?');
    params.push(options.provider);
  }
  if (options.startDate) {
    conditions.push('timestamp >= ?');
    params.push(options.startDate);
  }
  if (options.endDate) {
    conditions.push('timestamp <= ?');
    params.push(options.endDate);
  }
  
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limitClause = options.limit ? `LIMIT ? OFFSET ?` : '';
  if (options.limit) {
    params.push(options.limit);
    params.push(options.offset || 0);
  }
  
  return await db.all<UsageRecord[]>(`
    SELECT * FROM usage_records 
    ${whereClause}
    ORDER BY timestamp DESC
    ${limitClause}
  `, params);
}

export async function getDailyAggregations(options: {
  provider?: string;
  startDate?: string;
  endDate?: string;
} = {}) {
  const db = await getDb();
  const conditions: string[] = [];
  const params: string[] = [];
  
  if (options.provider) {
    conditions.push('provider = ?');
    params.push(options.provider);
  }
  if (options.startDate) {
    conditions.push('date >= ?');
    params.push(options.startDate);
  }
  if (options.endDate) {
    conditions.push('date <= ?');
    params.push(options.endDate);
  }
  
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  
  return await db.all<DailyAggregation[]>(`
    SELECT * FROM daily_aggregations 
    ${whereClause}
    ORDER BY date DESC
  `, params);
}

export async function getProviderStats() {
  const db = await getDb();
  
  return await db.all<{
    provider: string;
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    model_count: number;
  }[]>(`
    SELECT 
      provider,
      COUNT(*) as total_requests,
      SUM(prompt_tokens) as total_prompt_tokens,
      SUM(completion_tokens) as total_completion_tokens,
      SUM(total_tokens) as total_tokens,
      SUM(cost_usd) as total_cost_usd,
      COUNT(DISTINCT model) as model_count
    FROM usage_records
    GROUP BY provider
    ORDER BY total_cost_usd DESC
  `);
}

export async function getModelStats(provider?: string) {
  const db = await getDb();
  
  let sql = `
    SELECT 
      model,
      provider,
      COUNT(*) as total_requests,
      SUM(prompt_tokens) as total_prompt_tokens,
      SUM(completion_tokens) as total_completion_tokens,
      SUM(total_tokens) as total_tokens,
      SUM(cost_usd) as total_cost_usd
    FROM usage_records
  `;
  
  const params: string[] = [];
  if (provider) {
    sql += ' WHERE provider = ?';
    params.push(provider);
  }
  
  sql += ` GROUP BY model, provider ORDER BY total_cost_usd DESC`;
  
  return await db.all<{
    model: string;
    provider: string;
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
  }[]>(sql, params);
}

export async function getProviderConfigs(): Promise<ProviderConfig[]> {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM provider_configs ORDER BY name');
  return rows.map((row: any) => ({
    ...row,
    is_active: Boolean(row.is_active),
  })) as ProviderConfig[];
}

export async function updateProviderConfig(id: string, updates: Partial<Omit<ProviderConfig, 'id'>>) {
  const db = await getDb();
  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  
  if (updates.api_key !== undefined) {
    fields.push('api_key = ?');
    params.push(updates.api_key);
  }
  if (updates.is_active !== undefined) {
    fields.push('is_active = ?');
    params.push(updates.is_active ? 1 : 0);
  }
  
  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);
  
  await db.run(`
    UPDATE provider_configs 
    SET ${fields.join(', ')} 
    WHERE id = ?
  `, params);
}

export async function getTotalStats() {
  const db = await getDb();
  
  return await db.get<{
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    provider_count: number;
    model_count: number;
  }>(`
    SELECT 
      COUNT(*) as total_requests,
      SUM(prompt_tokens) as total_prompt_tokens,
      SUM(completion_tokens) as total_completion_tokens,
      SUM(total_tokens) as total_tokens,
      SUM(cost_usd) as total_cost_usd,
      COUNT(DISTINCT provider) as provider_count,
      COUNT(DISTINCT model) as model_count
    FROM usage_records
  `);
}
