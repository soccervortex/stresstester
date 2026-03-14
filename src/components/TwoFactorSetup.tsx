"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, Smartphone, Loader2, CheckCircle2 } from "lucide-react";
import Image from "next/image";

export default function TwoFactorSetup() {
  const [step, setStep] = useState<"initial" | "setup" | "verify" | "success">("initial");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const initiateSetup = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json() as { qrCodeUrl: string, secret: string, error?: string };
      if (data.error) throw new Error(data.error);
      setQrCodeUrl(data.qrCodeUrl);
      setSecret(data.secret);
      setStep("setup");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to initiate 2FA setup";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const verifySetup = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json() as { success: boolean, error?: string };
      if (data.error) throw new Error(data.error);
      setStep("success");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Invalid verification code";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && setStep("initial")}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-zinc-800 hover:bg-zinc-900">
          <ShieldCheck className="mr-2 h-4 w-4 text-[#00ff99]" />
          Enable 2FA
        </Button>
      </DialogTrigger>
      <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#00ff99]" />
            Two-Factor Authentication
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Secure your account with a TOTP authenticator app.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {step === "initial" && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-zinc-400">
                Add an extra layer of security to your account by requiring a verification code from your mobile device.
              </p>
              <Button 
                onClick={initiateSetup} 
                className="w-full bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
                disabled={loading}
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Start Setup"}
              </Button>
            </div>
          )}

          {step === "setup" && (
            <div className="space-y-6">
              <div className="flex justify-center bg-white p-4 rounded-xl">
                {qrCodeUrl && (
                  <Image src={qrCodeUrl} alt="2FA QR Code" width={200} height={200} />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xs text-zinc-400 text-center">
                  Scan the QR code with Google Authenticator, Authy, or any TOTP app.
                </p>
                <div className="p-3 bg-black rounded-lg border border-zinc-800 text-center">
                  <p className="text-[10px] text-zinc-500 uppercase font-semibold">Manual Secret</p>
                  <code className="text-sm text-[#00ff99] font-mono break-all">{secret}</code>
                </div>
              </div>
              <Button 
                onClick={() => setStep("verify")} 
                className="w-full bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
              >
                Continue to Verification
              </Button>
            </div>
          )}

          {step === "verify" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="token">Verification Code</Label>
                <Input
                  id="token"
                  placeholder="000000"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="border-zinc-800 bg-black text-center text-2xl tracking-[0.5em] focus:border-[#00ff99]"
                  maxLength={6}
                />
              </div>
              {error && <p className="text-xs text-red-400 text-center">{error}</p>}
              <Button 
                onClick={verifySetup} 
                className="w-full bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
                disabled={loading || token.length !== 6}
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Verify & Enable"}
              </Button>
            </div>
          )}

          {step === "success" && (
            <div className="space-y-4 text-center py-6">
              <div className="flex justify-center">
                <CheckCircle2 className="h-16 w-16 text-[#00ff99]" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">2FA Enabled!</h3>
                <p className="text-sm text-zinc-400">
                  Your account is now secured with two-factor authentication.
                </p>
              </div>
              <Button 
                onClick={() => window.location.reload()} 
                variant="outline"
                className="w-full border-zinc-800 hover:bg-zinc-900"
              >
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
