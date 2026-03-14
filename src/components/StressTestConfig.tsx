"use client";

import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, ShieldCheck, Settings2, Activity } from "lucide-react";

export default function StressTestConfig() {
  const [method, setMethod] = useState("GET");
  const [loadProfile, setLoadProfile] = useState("constant");
  const [concurrency, setConcurrency] = useState(50);
  const [duration, setDuration] = useState(60);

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
                  placeholder="https://api.example.com/v1/resource"
                  className="border-zinc-800 bg-black focus:border-[#00ff99]"
                />
                <Button variant="outline" className="border-zinc-800 hover:bg-zinc-900">
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Verify
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="method">Request Method</Label>
              <Select value={method} onValueChange={setMethod}>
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Profile Type</Label>
                  <Select value={loadProfile} onValueChange={setLoadProfile}>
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
                    onChange={(e) => setConcurrency(parseInt(e.target.value))}
                    className="border-zinc-800 bg-black"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Duration (seconds)</Label>
                  <Input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(parseInt(e.target.value))}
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
                />
              </div>
              {method !== "GET" && (
                <div className="space-y-2">
                  <Label>Request Body (JSON/Raw)</Label>
                  <textarea 
                    className="h-32 w-full rounded-md border border-zinc-800 bg-black p-3 text-sm outline-none focus:border-[#00ff99]"
                    placeholder='{ "key": "value" }'
                  />
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="flex justify-end pt-4">
            <Button className="bg-[#00ff99] font-semibold text-black hover:bg-[#00ff99]/90">
              <Play className="mr-2 h-4 w-4" />
              Start Stress Test
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
