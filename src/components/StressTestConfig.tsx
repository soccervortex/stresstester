"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, ShieldCheck, Settings2 } from "lucide-react";

export const REGIONS = [
  { id: "us-east", name: "US East (N. Virginia)", icon: "🇺🇸" },
  { id: "eu-west", name: "EU West (Ireland)", icon: "🇮🇪" },
  { id: "asia-pacific", name: "Asia Pacific (Tokyo)", icon: "🇯🇵" },
];

export default function StressTestConfig() {
  const router = useRouter();

  const [targetUrl, setTargetUrl] = useState("");
  const [method, setMethod] = useState("GET");
  const [loadProfile, setLoadProfile] = useState("constant");
  const [concurrency, setConcurrency] = useState(50);
  const [duration, setDuration] = useState(60);
  const [selectedRegions, setSelectedRegions] = useState<string[]>(["us-east"]);
  const [headersJson, setHeadersJson] = useState("{}");
  const [bodyRaw, setBodyRaw] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState("");

  const toggleRegion = (regionId: string) => {
    setSelectedRegions((prev) =>
      prev.includes(regionId)
        ? prev.length > 1
          ? prev.filter((id) => id !== regionId)
          : prev
        : [...prev, regionId]
    );
  };

  const startStressTest = async () => {
    setError("");

    const url = targetUrl.trim();
    if (!url) {
      setError("Please enter a target URL.");
      return;
    }

    try {
      JSON.parse(headersJson || "{}");
    } catch {
      setError("Headers must be valid JSON.");
      return;
    }

    setIsStarting(true);
    try {
      const res = await fetch("/api/tests/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          engine: "k6",
          method,
          headers: headersJson || "{}",
          body: method === "GET" ? undefined : (bodyRaw || undefined),
          loadProfile: {
            concurrency,
            durationSec: duration,
          },
          regions: selectedRegions,
        }),
      });

      const data = (await res.json()) as { testId?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to start the test.");
        return;
      }

      if (!data.testId) {
        setError("Test created, but no testId was returned.");
        return;
      }

      const nextUrl = `/dashboard/monitor?testId=${encodeURIComponent(data.testId)}`;
      router.push(nextUrl);
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname !== "/dashboard/monitor") {
          window.location.assign(nextUrl);
        }
      }, 150);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to start the test.");
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-[#00ff99]" />
            Test Configuration
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Define your attack parameters and load profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="target-url">Target URL</Label>
              <div className="flex gap-2">
                <Input
                  id="target-url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://api.example.com/v1/resource"
                  className="border-zinc-800 bg-black focus:border-[#00ff99]"
                />
                <Button variant="outline" className="border-zinc-800 hover:bg-zinc-900" disabled>
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Verify
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="method">Request Method</Label>
              <Select value={method} onValueChange={(val) => setMethod(val ?? "GET")}>
                <SelectTrigger className="border-zinc-800 bg-black">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs defaultValue="load" className="w-full">
            <TabsList className="grid w-full grid-cols-2 border-zinc-800 bg-black">
              <TabsTrigger value="load" className="data-[state=active]:bg-zinc-900">Load Profile</TabsTrigger>
              <TabsTrigger value="headers" className="data-[state=active]:bg-zinc-900">Headers & Body</TabsTrigger>
            </TabsList>
            
            <TabsContent value="load" className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label>Target Regions</Label>
                <div className="flex flex-wrap gap-2">
                  {REGIONS.map((region) => (
                    <Button
                      key={region.id}
                      variant={selectedRegions.includes(region.id) ? "default" : "outline"}
                      onClick={() => toggleRegion(region.id)}
                      className={`flex items-center gap-2 border-zinc-800 ${
                        selectedRegions.includes(region.id)
                          ? "bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
                          : "bg-black text-zinc-400 hover:bg-zinc-900"
                      }`}
                      size="sm"
                    >
                      <span>{region.icon}</span>
                      {region.name}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Profile Type</Label>
                  <Select value={loadProfile} onValueChange={(val) => setLoadProfile(val ?? "constant")}>
                    <SelectTrigger className="border-zinc-800 bg-black">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
                      <SelectItem value="constant">Constant Load</SelectItem>
                      <SelectItem value="ramp-up">Ramp-Up</SelectItem>
                      <SelectItem value="spike">Spike/Burst</SelectItem>
                      <SelectItem value="soak">Soak Test</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Concurrency (VUs)</Label>
                  <Input 
                    type="number" 
                    value={concurrency} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConcurrency(parseInt(e.target.value))}
                    className="border-zinc-800 bg-black"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Duration (seconds)</Label>
                  <Input 
                    type="number" 
                    value={duration} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDuration(parseInt(e.target.value))}
                    className="border-zinc-800 bg-black"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="headers" className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label>Custom Headers (JSON)</Label>
                <textarea 
                  className="h-32 w-full rounded-md border border-zinc-800 bg-black p-3 text-sm outline-none focus:border-[#00ff99]"
                  placeholder='{ "Authorization": "Bearer token", "Content-Type": "application/json" }'
                  value={headersJson}
                  onChange={(e) => setHeadersJson(e.target.value)}
                />
              </div>
              {method !== "GET" && (
                <div className="space-y-2">
                  <Label>Request Body (JSON/Raw)</Label>
                  <textarea 
                    className="h-32 w-full rounded-md border border-zinc-800 bg-black p-3 text-sm outline-none focus:border-[#00ff99]"
                    placeholder='{ "key": "value" }'
                    value={bodyRaw}
                    onChange={(e) => setBodyRaw(e.target.value)}
                  />
                </div>
              )}
            </TabsContent>
          </Tabs>

          {error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end pt-4">
            <Button
              className="bg-[#00ff99] font-semibold text-black hover:bg-[#00ff99]/90"
              onClick={startStressTest}
              disabled={isStarting}
            >
              <Play className="mr-2 h-4 w-4" />
              {isStarting ? "Starting..." : "Start Stress Test"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
