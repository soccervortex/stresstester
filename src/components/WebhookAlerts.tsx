"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Bell, 
  Plus, 
  Trash2, 
  Webhook, 
  AlertTriangle, 
  Loader2,
  Settings2
} from "lucide-react";

interface Webhook {
  _id: string;
  name: string;
  url: string;
  criteria: {
    maxErrorRate: number;
    maxLatencyP95: number;
  };
  enabled: boolean;
  createdAt: string;
}

export default function WebhookAlerts() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [maxErrorRate, setMaxErrorRate] = useState(5);
  const [maxLatencyP95, setMaxLatencyP95] = useState(2000);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchWebhooks();
  }, []);

  const fetchWebhooks = async () => {
    try {
      const res = await fetch("/api/webhooks");
      const data = await res.json();
      setWebhooks(data);
    } catch (err) {
      console.error("Failed to fetch webhooks:", err);
    } finally {
      setFetching(false);
    }
  };

  const createWebhook = async () => {
    if (!url) return;
    setLoading(true);
    try {
      await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name, 
          url, 
          criteria: { maxErrorRate, maxLatencyP95 } 
        }),
      });
      setName("");
      setUrl("");
      fetchWebhooks();
    } catch (err) {
      console.error("Failed to create webhook:", err);
    } finally {
      setLoading(false);
    }
  };

  const deleteWebhook = async (id: string) => {
    if (!confirm("Are you sure you want to delete this webhook?")) return;
    try {
      await fetch(`/api/webhooks/${id}`, { method: "DELETE" });
      fetchWebhooks();
    } catch (err) {
      console.error("Failed to delete webhook:", err);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#00ff99]" />
            Connectivity & Webhooks
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Configure external integrations to receive alerts when performance thresholds are breached.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="webhook-name">Friendly Name</Label>
              <Input
                id="webhook-name"
                placeholder="Slack Notifications"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-zinc-800 bg-black focus:border-[#00ff99]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="webhook-url">Webhook URL</Label>
              <Input
                id="webhook-url"
                placeholder="https://hooks.slack.com/services/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="border-zinc-800 bg-black focus:border-[#00ff99]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Fail if Error Rate &gt; (%)</Label>
              <Input
                type="number"
                value={maxErrorRate}
                onChange={(e) => setMaxErrorRate(parseInt(e.target.value))}
                className="border-zinc-800 bg-black"
              />
            </div>
            <div className="space-y-2">
              <Label>Fail if P95 Latency &gt; (ms)</Label>
              <Input
                type="number"
                value={maxLatencyP95}
                onChange={(e) => setMaxLatencyP95(parseInt(e.target.value))}
                className="border-zinc-800 bg-black"
              />
            </div>
          </div>

          <Button 
            onClick={createWebhook} 
            disabled={loading || !url}
            className="w-full bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Add Webhook Alert
          </Button>

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-400">Active Webhooks</h4>
            {fetching ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-800" />
              </div>
            ) : webhooks.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-zinc-800">
                <p className="text-sm text-zinc-500">No active webhooks.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {webhooks.map((webhook) => (
                  <div 
                    key={webhook._id} 
                    className="p-4 rounded-xl border border-zinc-800 bg-black/40 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Webhook className="h-4 w-4 text-[#00ff99]" />
                        <span className="font-semibold text-zinc-100">{webhook.name}</span>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => deleteWebhook(webhook._id)}
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-amber-500" />
                        Error Rate &gt; {webhook.criteria.maxErrorRate}%
                      </div>
                      <div className="flex items-center gap-1">
                        <Settings2 className="h-3 w-3 text-blue-500" />
                        P95 &gt; {webhook.criteria.maxLatencyP95}ms
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
