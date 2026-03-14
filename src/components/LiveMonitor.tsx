"use client";

import React, { useEffect, useRef, useState } from "react";
import { io as ClientIO } from "socket.io-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { Activity } from "lucide-react";

interface MonitorProps {
  testId: string;
}

export default function LiveMonitor({ testId }: MonitorProps) {
  const [data, setData] = useState<{timestamp: number, rps: number, latency: number}[]>([]);
  const [status, setStatus] = useState<"connecting" | "live" | "error">("connecting");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [lastUpdateAt, setLastUpdateAt] = useState<number | null>(null);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [chartReady, setChartReady] = useState(false);
  const [metrics, setMetrics] = useState({
    rps: 0,
    successRate: 0,
    avgLatency: 0,
    errorCount: 0,
  });

  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;

    const update = () => {
      const nextReady = el.clientWidth > 0 && el.clientHeight > 0;
      setChartReady(nextReady);
    };

    update();

    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let socket: ReturnType<typeof ClientIO> | null = null;
    let cancelled = false;

    const init = async () => {
      try {
        // Ensure the Next.js API route runs at least once so the server attaches Socket.IO
        await fetch("/api/socket", { cache: "no-store" });
        if (cancelled) return;

        socket = ClientIO({
          path: "/api/socket",
        });

        socket.on("connect", () => {
          setStatus("live");
          setStatusMessage("");
          socket?.emit("join-test", testId);
        });

        socket.on("connect_error", (err) => {
          setStatus("error");
          setStatusMessage(err?.message || "Failed to connect to live monitor.");
        });

        socket.on(`test-updates-${testId}`, (update: { rps: number, successRate: number, latency: number, errors: number, timestamp: number }) => {
          setData((prev) => [...prev.slice(-20), update]);
          setLastUpdateAt(update.timestamp);
          setMetrics({
            rps: update.rps,
            successRate: update.successRate,
            avgLatency: update.latency,
            errorCount: update.errors,
          });
        });
      } catch (e: unknown) {
        setStatus("error");
        setStatusMessage(e instanceof Error ? e.message : "Failed to initialize live monitoring.");
      }
    };

    void init();

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [testId, setStatus]);

  return (
    <div className="space-y-6">
      {status !== "live" ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-300">
          {status === "connecting" ? "Connecting to live stream…" : (statusMessage || "Live stream unavailable.")}
        </div>
      ) : null}

      {status === "live" ? (
        <div className="text-xs text-zinc-500">
          Last update:{" "}
          <span className="text-zinc-300">
            {lastUpdateAt ? new Date(lastUpdateAt).toLocaleTimeString() : "—"}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Requests Per Second
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#00ff99]">{metrics.rps}</div>
            <p className="text-xs text-zinc-500 mt-1">Live throughput</p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Avg Latency
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">{metrics.avgLatency}ms</div>
            <p className="text-xs text-zinc-500 mt-1">Response time</p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">{metrics.successRate}%</div>
            <p className="text-xs text-zinc-500 mt-1">Healthy responses</p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Errors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">{metrics.errorCount}</div>
            <p className="text-xs text-zinc-500 mt-1">Failed requests</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#00ff99]" />
            Real-Time Latency & Throughput
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div ref={chartContainerRef} className="h-[300px] w-full" style={{ minHeight: 300, minWidth: 0 }}>
            {chartReady ? (
              <ResponsiveContainer width="100%" height="100%" minHeight={300} minWidth={0}>
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorRps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ff99" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00ff99" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis 
                    dataKey="timestamp" 
                    hide 
                  />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#09090b", border: "1px solid #27272a" }}
                    itemStyle={{ color: "#00ff99" }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="rps" 
                    stroke="#00ff99" 
                    fillOpacity={1} 
                    fill="url(#colorRps)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="latency" 
                    stroke="#60a5fa" 
                    fillOpacity={0} 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full rounded-xl border border-zinc-900 bg-zinc-950/40" />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
