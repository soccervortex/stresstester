"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Key, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  Loader2, 
  Shield
} from "lucide-react";

interface ApiKey {
  _id: string;
  name: string;
  lastFour: string;
  createdAt: string;
}

export default function ApiKeyManagement() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchKeys();
  }, []);

  const fetchKeys = async () => {
    try {
      const res = await fetch("/api/keys");
      const data = await res.json();
      setKeys(data);
    } catch (err) {
      console.error("Failed to fetch keys:", err);
    } finally {
      setFetching(false);
    }
  };

  const createKey = async () => {
    if (!newKeyName) return;
    setLoading(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName }),
      });
      const data = await res.json();
      setGeneratedKey(data.key);
      setNewKeyName("");
      fetchKeys();
    } catch (err) {
      console.error("Failed to create key:", err);
    } finally {
      setLoading(false);
    }
  };

  const deleteKey = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this API key?")) return;
    try {
      await fetch(`/api/keys/${id}`, { method: "DELETE" });
      fetchKeys();
    } catch (err) {
      console.error("Failed to delete key:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-[#00ff99]" />
            API Keys
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Manage secret keys to trigger stress tests from your CI/CD pipelines.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="key-name">Key Name</Label>
              <Input
                id="key-name"
                placeholder="e.g. GitHub Actions"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="border-zinc-800 bg-black focus:border-[#00ff99]"
              />
            </div>
            <Button 
              onClick={createKey} 
              disabled={loading || !newKeyName}
              className="bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Generate Key
            </Button>
          </div>

          {generatedKey && (
            <div className="rounded-xl border border-[#00ff99]/20 bg-[#00ff99]/5 p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#00ff99]">
                <Shield className="h-4 w-4" />
                <span className="text-sm font-semibold">New API Key Generated</span>
              </div>
              <p className="text-xs text-zinc-400">
                Copy this key now. For security reasons, it won&apos;t be shown again.
              </p>
              <div className="flex gap-2">
                <code className="flex-1 block p-2 bg-black rounded border border-zinc-800 text-sm font-mono text-white break-all">
                  {generatedKey}
                </code>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => copyToClipboard(generatedKey)}
                  className="border-zinc-800 hover:bg-zinc-900"
                >
                  {copied ? <Check className="h-4 w-4 text-[#00ff99]" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setGeneratedKey(null)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                I&apos;ve saved this key
              </Button>
            </div>
          )}

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-400">Your Keys</h4>
            {fetching ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-800" />
              </div>
            ) : keys.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-zinc-800">
                <p className="text-sm text-zinc-500">No API keys found.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {keys.map((key) => (
                  <div 
                    key={key._id} 
                    className="flex items-center justify-between p-3 rounded-xl border border-zinc-800 bg-black/40"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-200">{key.name}</p>
                      <p className="text-xs text-zinc-500 font-mono">sk_••••••••{key.lastFour}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] text-zinc-600 uppercase tracking-wider">
                        Created {new Date(key.createdAt).toLocaleDateString()}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => deleteKey(key._id)}
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
