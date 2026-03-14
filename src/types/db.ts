import { ObjectId } from "mongodb";

export interface User {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  name?: string;
  plan: "free" | "pro" | "enterprise";
  twoFactorSecret?: string;
  isTwoFactorEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Team {
  _id?: ObjectId;
  name: string;
  ownerId: ObjectId;
  members: Array<{
    userId: ObjectId;
    role: "admin" | "member";
  }>;
  createdAt: Date;
}

export interface ApiKey {
  _id?: ObjectId;
  userId: ObjectId;
  teamId?: ObjectId;
  key: string; // Hashed or encrypted
  name: string;
  lastUsed?: Date;
  createdAt: Date;
}

export interface TargetDomain {
  _id?: ObjectId;
  userId: ObjectId;
  teamId?: ObjectId;
  url: string;
  status: "verified" | "unverified" | "pending";
  verificationMethod: "file" | "dns" | "meta";
  verificationToken: string;
  createdAt: Date;
}

export interface StressTest {
  _id?: ObjectId;
  userId: ObjectId;
  teamId?: ObjectId;
  targetId: ObjectId;
  config: {
    method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    protocol: "http" | "https" | "http2" | "ws";
    headers: Record<string, string>;
    body?: string;
    loadProfile: {
      type: "constant" | "ramp-up" | "spike" | "soak";
      concurrency: number;
      durationSec: number;
      rampUpSec?: number;
    };
    regions: string[];
  };
  results?: {
    totalRequests: number;
    successCount: number;
    errorCount: number;
    p50: number;
    p90: number;
    p95: number;
    p99: number;
    avgRps: number;
    errors: Array<{
      code: number;
      count: number;
    }>;
  };
  status: "pending" | "running" | "completed" | "failed";
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}
