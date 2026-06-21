"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import {
  DollarSign,
  Activity,
  Cpu,
  Layers,
  TrendingUp,
  Server,
  Settings,
  RefreshCw,
  CreditCard,
  Wallet,
} from "lucide-react";

const COLORS = [
  "#172a4f",
  "#b1841d",
  "#4a5568",
  "#718096",
  "#a0aec0",
  "#cbd5e0",
];

interface DashboardData {
  total: {
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    provider_count: number;
    model_count: number;
  };
  providers: {
    provider: string;
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    model_count: number;
  }[];
  models: {
    model: string;
    provider: string;
    total_requests: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
  }[];
  recent: {
    id: string;
    provider: string;
    model: string;
    timestamp: string;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cost_usd: number;
    status: string;
  }[];
  credits?: {
    provider: string;
    total_credits?: number;
    total_usage?: number;
    remaining?: number;
    balance?: string;
    currency?: string;
    status: string;
  }[];
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/usage")
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#172a4f]"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Failed to load dashboard data</p>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 4,
    }).format(value || 0);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("en-US").format(value || 0);
  };

  const providerData = data.providers.map((p) => ({
    name: p.provider,
    cost: p.total_cost_usd,
    tokens: p.total_tokens,
    requests: p.total_requests,
  }));

  const modelData = data.models.slice(0, 10).map((m) => ({
    name: m.model.split("/").pop() || m.model,
    fullName: m.model,
    cost: m.total_cost_usd,
    tokens: m.total_tokens,
    provider: m.provider,
  }));

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#172a4f]">
              API Usage Dashboard
            </h1>
            <p className="text-gray-500 mt-1">
              Track token usage and costs across all LLM providers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/settings"
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#172a4f] border border-[#172a4f] rounded-md hover:bg-[#172a4f] hover:text-white transition-colors"
            >
              <Settings className="w-4 h-4" />
              Settings
            </a>
            <a
              href="/fetch"
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-[#b1841d] rounded-md hover:bg-[#8a6a17] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Fetch
            </a>
            <Badge variant="outline" className="text-[#b1841d] border-[#b1841d]">
              <Activity className="w-3 h-3 mr-1" />
              Live
            </Badge>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Cost
              </CardTitle>
              <DollarSign className="h-4 w-4 text-[#b1841d]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#172a4f]">
                {formatCurrency(data.total.total_cost_usd)}
              </div>
              <p className="text-xs text-gray-500">
                Across {data.total.provider_count} providers
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tokens
              </CardTitle>
              <Layers className="h-4 w-4 text-[#172a4f]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#172a4f]">
                {formatNumber(data.total.total_tokens)}
              </div>
              <p className="text-xs text-gray-500">
                {formatNumber(data.total.total_prompt_tokens)} prompt +{" "}
                {formatNumber(data.total.total_completion_tokens)} completion
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Requests
              </CardTitle>
              <Server className="h-4 w-4 text-[#172a4f]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#172a4f]">
                {formatNumber(data.total.total_requests)}
              </div>
              <p className="text-xs text-gray-500">
                Across {data.total.model_count} models
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg Cost/Request
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-[#b1841d]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#172a4f]">
                {formatCurrency(
                  data.total.total_requests > 0
                    ? data.total.total_cost_usd / data.total.total_requests
                    : 0
                )}
              </div>
              <p className="text-xs text-gray-500">Per API call average</p>
            </CardContent>
          </Card>
        </div>

        {/* Credit Balance Cards */}
        {data.credits && data.credits.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-[#172a4f] flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Credit Balances
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {data.credits.map((credit) => (
                <Card key={credit.provider}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium capitalize">
                      {credit.provider}
                    </CardTitle>
                    <CreditCard className="h-4 w-4 text-[#b1841d]" />
                  </CardHeader>
                  <CardContent>
                    {credit.status === 'active' && (
                      <div>
                        <div className="text-2xl font-bold text-[#172a4f]">
                          {credit.remaining !== undefined
                            ? formatCurrency(credit.remaining)
                            : credit.balance
                              ? `$${credit.balance}`
                              : 'N/A'}
                        </div>
                        <p className="text-xs text-gray-500">
                          {credit.total_credits && credit.total_usage
                            ? `${formatCurrency(credit.total_usage)} / ${formatCurrency(credit.total_credits)} used`
                            : credit.currency
                              ? `Currency: ${credit.currency}`
                              : 'Available balance'}
                        </p>
                      </div>
                    )}
                    {credit.status === 'no_key' && (
                      <div>
                        <div className="text-2xl font-bold text-gray-400">—</div>
                        <p className="text-xs text-gray-500">No API key configured</p>
                      </div>
                    )}
                    {credit.status === 'invalid_key' && (
                      <div>
                        <div className="text-2xl font-bold text-red-500">Error</div>
                        <p className="text-xs text-red-500">Invalid or expired key</p>
                      </div>
                    )}
                    {credit.status === 'no_balance_endpoint' && (
                      <div>
                        <div className="text-2xl font-bold text-[#172a4f]">Active</div>
                        <p className="text-xs text-gray-500">Key valid, no balance API</p>
                      </div>
                    )}
                    {credit.status === 'error' && (
                      <div>
                        <div className="text-2xl font-bold text-red-500">Error</div>
                        <p className="text-xs text-red-500">Failed to fetch balance</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Charts */}
        <Tabs defaultValue="providers" className="space-y-4">
          <TabsList>
            <TabsTrigger value="providers">By Provider</TabsTrigger>
            <TabsTrigger value="models">By Model</TabsTrigger>
            <TabsTrigger value="recent">Recent Requests</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
          </TabsList>

          <TabsContent value="providers" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Cost by Provider</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={providerData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="cost"
                      >
                        {providerData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any) => formatCurrency(Number(value))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Tokens by Provider</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={providerData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip
                        formatter={(value: any) => formatNumber(Number(value))}
                      />
                      <Bar dataKey="tokens" fill="#172a4f" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Provider Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.providers.map((provider) => (
                    <div
                      key={provider.provider}
                      className="p-4 border rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-[#172a4f] capitalize">
                          {provider.provider}
                        </h3>
                        <Badge variant="secondary">
                          {provider.model_count} models
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Cost:</span>
                          <span className="font-medium">
                            {formatCurrency(provider.total_cost_usd)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Tokens:</span>
                          <span className="font-medium">
                            {formatNumber(provider.total_tokens)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Requests:</span>
                          <span className="font-medium">
                            {formatNumber(provider.total_requests)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="models" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Top Models by Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={modelData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(Number(value))}
                    />
                    <Bar dataKey="cost" fill="#b1841d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="recent" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.recent.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">
                      No requests recorded yet. Start using your APIs to see data here.
                    </p>
                  ) : (
                    data.recent.map((record) => (
                      <div
                        key={record.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Cpu className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="font-medium text-sm">
                              {record.model}
                            </p>
                            <p className="text-xs text-gray-500">
                              {record.provider} ·{" "}
                              {new Date(record.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-sm">
                            {formatCurrency(record.cost_usd)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatNumber(record.total_tokens)} tokens
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            <DailyTrendsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function DailyTrendsTab() {
  const [trends, setTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/usage?type=daily")
      .then((res) => res.json())
      .then((data) => {
        setTrends(data.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#172a4f]"></div>
      </div>
    );
  }

  if (trends.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <p className="text-gray-500 text-center">
            No daily trend data available yet. Usage will be aggregated as data is collected.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Group by date for the line chart
  const dateMap = new Map();
  trends.forEach((t) => {
    const existing = dateMap.get(t.date) || {
      date: t.date,
      total_cost: 0,
      total_tokens: 0,
      total_requests: 0,
    };
    existing.total_cost += t.total_cost_usd;
    existing.total_tokens += t.total_tokens;
    existing.total_requests += t.total_requests;
    dateMap.set(t.date, existing);
  });
  const dailyData = Array.from(dateMap.values()).sort(
    (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Provider breakdown by date
  const providerDateMap = new Map();
  trends.forEach((t) => {
    const key = `${t.date}_${t.provider}`;
    providerDateMap.set(key, {
      date: t.date,
      provider: t.provider,
      cost: t.total_cost_usd,
      tokens: t.total_tokens,
    });
  });

  const providerTrends = Array.from(providerDateMap.values());
  const providers = [...new Set(providerTrends.map((t: any) => t.provider))];

  const formatShortDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrencyShort = (value: number) => {
    return `$${(value || 0).toFixed(4)}`;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Daily Cost Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                />
                <YAxis />
                <Tooltip
                  formatter={(value: any) => formatCurrencyShort(Number(value))}
                  labelFormatter={(label: any) =>
                    new Date(label).toLocaleDateString()
                  }
                />
                <Line
                  type="monotone"
                  dataKey="total_cost"
                  stroke="#172a4f"
                  strokeWidth={2}
                  dot={{ fill: "#172a4f" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily Token Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                />
                <YAxis />
                <Tooltip
                  formatter={(value: any) =>
                    new Intl.NumberFormat("en-US").format(Number(value) || 0)
                  }
                  labelFormatter={(label: any) =>
                    new Date(label).toLocaleDateString()
                  }
                />
                <Line
                  type="monotone"
                  dataKey="total_tokens"
                  stroke="#b1841d"
                  strokeWidth={2}
                  dot={{ fill: "#b1841d" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cost by Provider Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart
              data={dailyData.map((d: any) => {
                const result: any = { date: d.date };
                providers.forEach((p) => {
                  const match = providerTrends.find(
                    (t: any) => t.date === d.date && t.provider === p
                  );
                  result[p] = match ? match.cost : 0;
                });
                return result;
              })}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={formatShortDate} />
              <YAxis />
              <Tooltip
                formatter={(value: any) => formatCurrencyShort(Number(value))}
                labelFormatter={(label: any) =>
                  new Date(label).toLocaleDateString()
                }
              />
              {providers.map((provider, index) => (
                <Line
                  key={provider}
                  type="monotone"
                  dataKey={provider}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  dot={{ fill: COLORS[index % COLORS.length] }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
