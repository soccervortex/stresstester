"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  History, 
  Download, 
  CheckCircle2, 
  XCircle, 
  Clock,
  BarChart3,
  Loader2
} from "lucide-react";

interface TestResult {
  _id: string;
  url: string;
  config: {
    method: string;
    loadProfile: {
      concurrency: number;
      durationSec: number;
    };
  };
  results?: {
    totalRequests: number;
    successCount: number;
    errorCount: number;
    p50: number;
    p95: number;
    p99: number;
    avgRps: number;
  };
  status: "pending" | "running" | "completed" | "failed";
  createdAt: string;
}

export default function HistoricalArchive() {
  const router = useRouter();
  const [tests, setTests] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/tests/history");
      const data = await res.json();
      setTests(data);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = (test: TestResult) => {
    if (!test.results) return;
    
    const headers = ["Metric", "Value"];
    const rows = [
      ["Target URL", test.url],
      ["Method", test.config.method],
      ["Concurrency", test.config.loadProfile.concurrency.toString()],
      ["Duration", test.config.loadProfile.durationSec.toString()],
      ["Total Requests", test.results.totalRequests.toString()],
      ["Success Count", test.results.successCount.toString()],
      ["Error Count", test.results.errorCount.toString()],
      ["P50 Latency", `${test.results.p50}ms`],
      ["P95 Latency", `${test.results.p95}ms`],
      ["P99 Latency", `${test.results.p99}ms`],
      ["Avg RPS", test.results.avgRps.toFixed(2)],
    ];

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `stress-test-${test._id}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const viewDetails = (test: TestResult) => {
    router.push(`/dashboard/monitor?testId=${encodeURIComponent(test._id)}`);
  };

  return (
    <div className="space-y-6">
      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#00ff99]" />
            Execution History
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Access logs and performance data from previous simulation runs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-zinc-800" />
            </div>
          ) : tests.length === 0 ? (
            <div className="text-center py-12 rounded-xl border border-dashed border-zinc-800">
              <p className="text-sm text-zinc-500">No test history found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-left py-3 px-4 font-medium">Target</th>
                    <th className="text-left py-3 px-4 font-medium">Config</th>
                    <th className="text-left py-3 px-4 font-medium">Metrics (P95)</th>
                    <th className="text-left py-3 px-4 font-medium">Date</th>
                    <th className="text-right py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {tests.map((test) => (
                    <tr key={test._id} className="hover:bg-zinc-900/50 transition-colors">
                      <td className="py-4 px-4">
                        {test.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : test.status === "failed" ? (
                          <XCircle className="h-4 w-4 text-red-500" />
                        ) : (
                          <Clock className="h-4 w-4 text-zinc-500 animate-pulse" />
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="max-w-[200px] truncate font-medium text-zinc-200" title={test.url}>
                          {test.url}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-zinc-400">
                        {test.config.method} • {test.config.loadProfile.concurrency} VUs
                      </td>
                      <td className="py-4 px-4">
                        {test.results ? (
                          <span className="text-[#00ff99]">{test.results.p95}ms</span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-zinc-500 text-xs">
                        {new Date(test.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          {test.results && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => exportToCSV(test)}
                              className="h-8 w-8 text-zinc-400 hover:text-white"
                              title="Download CSV"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-zinc-400 hover:text-white"
                            title="View Details"
                            onClick={() => viewDetails(test)}
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
