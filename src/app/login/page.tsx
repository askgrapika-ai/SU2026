"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Mail, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EVENT_INFO } from "@/lib/constants";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Authentication will be activated in Phase 2 with Supabase Auth integration.");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-soft-green text-[#426C5B] font-bold text-2xl shadow-xs">
            ❀
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary">
            {EVENT_INFO.nameEnglish}
          </h1>
          <p className="text-xs text-ink-secondary">
            Management Portal · Internal Access Only
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-border shadow-card">
          <CardHeader className="space-y-1 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Sign In</CardTitle>
              <Badge variant="outline" className="text-[10px]">
                Phase 2 Module
              </Badge>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Enter your authorized organization credentials to access the management workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 h-4 w-4 text-ink-muted pointer-events-none" />
                  <Input
                    type="email"
                    placeholder="member@akonditrust.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 h-4 w-4 text-ink-muted pointer-events-none" />
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <Button type="submit" className="w-full font-medium">
                Sign In to Workspace
              </Button>
            </form>

            <div className="mt-5 rounded-xl bg-soft-green/50 border border-[#D5E3DA] p-3 text-[11px] text-[#426C5B] flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Authorized Access Only:</strong> This console is strictly reserved for Akondi Simhachalam Services Trust event organizers. Parents, students, and general participants cannot sign in.
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Back Link */}
        <div className="text-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Return to Dashboard (Phase 1 Preview)
          </Link>
        </div>
      </div>
    </div>
  );
}
