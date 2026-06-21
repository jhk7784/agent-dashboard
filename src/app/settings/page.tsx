"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Eye,
  EyeOff,
  Save,
  CheckCircle,
  AlertCircle,
  Server,
  Key,
} from "lucide-react";

interface ProviderConfig {
  id: string;
  name: string;
  api_key: string | null;
  base_url: string | null;
  is_active: boolean;
}

export default function SettingsPage() {
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/usage?type=configs")
      .then((res) => res.json())
      .then((data) => {
        setProviders(data.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const updateApiKey = async (id: string, apiKey: string) => {
    setSaving(id);
    setMessage(null);

    try {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "config",
          id,
          updates: { api_key: apiKey || null },
        }),
      });

      if (res.ok) {
        setMessage({ type: "success", text: `API key saved for ${id}` });
        setProviders((prev) =>
          prev.map((p) => (p.id === id ? { ...p, api_key: apiKey } : p))
        );
      } else {
        setMessage({ type: "error", text: "Failed to save API key" });
      }
    } catch {
      setMessage({ type: "error", text: "Network error" });
    } finally {
      setSaving(null);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    try {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "config",
          id,
          updates: { is_active: isActive },
        }),
      });

      if (res.ok) {
        setProviders((prev) =>
          prev.map((p) => (p.id === id ? { ...p, is_active: isActive } : p))
        );
      }
    } catch {
      // silent fail
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#172a4f]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-[#172a4f]">Settings</h1>
          <p className="text-gray-500 mt-1">
            Manage API keys and provider configurations
          </p>
        </div>

        {message && (
          <div
            className={`flex items-center gap-2 p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Provider Cards */}
        <div className="space-y-4">
          {providers.map((provider) => (
            <Card key={provider.id}>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Server className="h-5 w-5 text-[#172a4f]" />
                    <CardTitle className="text-lg">{provider.name}</CardTitle>
                  </div>
                  <Badge
                    variant={provider.is_active ? "default" : "secondary"}
                    className={
                      provider.is_active
                        ? "bg-[#172a4f] text-white"
                        : "bg-gray-200 text-gray-500"
                    }
                  >
                    {provider.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Base URL
                    </label>
                    <Input
                      value={provider.base_url || ""}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Provider ID
                    </label>
                    <Input value={provider.id} disabled className="bg-gray-50" />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                          <Key className="h-4 w-4" />
                          API Key
                        </label>
                        <div className="flex gap-2">
                          <Input
                            type={showKey[provider.id] ? "text" : "password"}
                            placeholder={
                              provider.api_key
                                ? "••••••••••••••••"
                                : "Enter API key..."
                            }
                            defaultValue={provider.api_key || ""}
                            onChange={(e) => {
                              setProviders((prev) =>
                                prev.map((p) =>
                                  p.id === provider.id
                                    ? { ...p, api_key: e.target.value }
                                    : p
                                )
                              );
                            }}
                            className="flex-1"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              setShowKey((prev) => ({
                                ...prev,
                                [provider.id]: !prev[provider.id],
                              }))
                            }
                          >
                            {showKey[provider.id] ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            onClick={() =>
                              updateApiKey(
                                provider.id,
                                providers.find((p) => p.id === provider.id)?.api_key ||
                                  ""
                              )
                            }
                            disabled={saving === provider.id}
                            className="bg-[#172a4f] hover:bg-[#0f1d38] text-white"
                          >
                            {saving === provider.id ? (
                              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm text-gray-500">
                    {provider.is_active
                      ? "Provider is enabled for tracking"
                      : "Provider is disabled"}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleActive(provider.id, !provider.is_active)}
                  >
                    {provider.is_active ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Info Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">API Key Security</p>
                <p>
                  API keys are stored in the local SQLite database. For production
                  use, consider using environment variables or a secure vault.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
