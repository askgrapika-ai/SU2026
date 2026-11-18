"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck, Radio, Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { EVENT_INFO, INITIAL_COMPETITIONS } from "@/lib/constants";

export default function PublicLiveDisplayPage() {
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#F3F4EF] text-[#29332F] p-4 sm:p-6 lg:p-8 flex flex-col font-sans">
      {/* Top Banner & Clock */}
      <header className="rounded-2xl bg-white border border-[#DFE5DC] p-5 sm:p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#426C5B]">
              {EVENT_INFO.organization} Presents
            </span>
            <span className="text-gray-300">·</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-[#426C5B] animate-ping" />
              Live LED Display Board
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#29332F]">
            {EVENT_INFO.nameEnglish}
          </h1>
          <p className="text-xs text-[#77817B] mt-0.5">
            {EVENT_INFO.name} · {EVENT_INFO.dates} · Visakhapatnam
          </p>
        </div>

        {/* Live Clock & Back to Admin */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#426C5B] tracking-tight">
              {timeStr || "--:--:--"}
            </div>
            <div className="text-[11px] text-[#77817B] font-medium flex items-center justify-end gap-1">
              <Clock className="h-3 w-3" />
              Indian Standard Time (IST)
            </div>
          </div>
          <Link
            href="/dashboard"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-[#DFE5DC] bg-[#F7F8F6] px-3 py-2 text-xs font-semibold text-[#526058] hover:bg-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Admin Console
          </Link>
        </div>
      </header>

      {/* Main Grid: Happening Now + Venue Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left Column: Live & Upcoming (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* HAPPENING NOW */}
          <div className="rounded-2xl bg-white border border-[#DFE5DC] p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDF0EB] mb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#426C5B] animate-pulse" />
                <h2 className="text-sm font-bold tracking-wider uppercase text-[#64736A]">
                  HAPPENING NOW
                </h2>
              </div>
              <StatusBadge status="LIVE" pulse={true} />
            </div>

            <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E6EAE5] space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#426C5B] uppercase tracking-wider block">
                    Day 1 · Competition 01
                  </span>
                  <h3 className="text-lg font-bold text-[#29332F] mt-0.5">
                    భగవద్గీత (Bhagavad Gita)
                  </h3>
                  <p className="text-xs text-[#77817B] mt-0.5">
                    Main Stage · All Eligible Categories · Started 10:00 AM
                  </p>
                </div>
                <StatusBadge status="In Progress" />
              </div>
            </div>
          </div>

          {/* UP NEXT */}
          <div className="rounded-2xl bg-white border border-[#DFE5DC] p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDF0EB] mb-4">
              <h2 className="text-sm font-bold tracking-wider uppercase text-[#64736A]">
                UP NEXT TODAY
              </h2>
              <span className="text-xs text-[#77817B]">Day 1 Schedule</span>
            </div>

            <div className="space-y-3">
              {INITIAL_COMPETITIONS.slice(1, 4).map((comp, idx) => (
                <div
                  key={comp.code}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[#EDF0EB] bg-white hover:bg-[#FAFBF9] transition-colors"
                >
                  <div>
                    <span className="text-[10px] font-bold text-[#77817B] uppercase tracking-wider">
                      {comp.day} · {comp.code}
                    </span>
                    <h4 className="text-sm font-bold text-[#29332F] mt-0.5">
                      {comp.teluguName} ({comp.englishName})
                    </h4>
                    <p className="text-xs text-[#77817B]">
                      Venue: Hall 0{idx + 1} · Eligible: {comp.eligibleCategories.join(", ")}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <StatusBadge status="Upcoming" />
                    <span className="text-[11px] text-[#A47A36] font-medium block">
                      Reg closes at T-10m
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Venue Status & Announcements (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Venue Status */}
          <div className="rounded-2xl bg-white border border-[#DFE5DC] p-5 shadow-sm">
            <h2 className="text-sm font-bold tracking-wider uppercase text-[#64736A] pb-3 border-b border-[#EDF0EB] mb-4">
              VENUE STATUS
            </h2>

            <div className="space-y-2.5">
              {[
                { venue: "Main Stage", active: "భగవద్గీత (Bhagavad Gita)", status: "Occupied" },
                { venue: "Secondary Stage", active: "Stage Preparations", status: "Available" },
                { venue: "Hall 01", active: "Scheduled: భాగవత పద్య పారాయణం", status: "Ready" },
                { venue: "Hall 02", active: "Scheduled: బుర్రకథ (Burrakatha)", status: "Ready" },
                { venue: "Room 01", active: "Stage Crew Inspection", status: "Available" },
              ].map((v) => (
                <div
                  key={v.venue}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FAFBF9] border border-[#EDF0EB]"
                >
                  <div>
                    <div className="text-xs font-bold text-[#29332F]">{v.venue}</div>
                    <div className="text-[11px] text-[#77817B]">{v.active}</div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
            </div>
          </div>

          {/* Live Announcements Ticker */}
          <div className="rounded-2xl bg-[#FBF1DF] border border-[#E8D6B7] p-4 text-[#7A551E] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-4 w-4 text-[#A47A36]" />
              IMPORTANT ANNOUNCEMENT
            </div>
            <p className="text-xs leading-relaxed font-medium">
              Participants registered for <strong>భాగవత పద్య పారాయణం</strong>, please report to <strong>Hall 01</strong> at 10:20 AM with your registration tokens.
            </p>
          </div>

          {/* Privacy Protection Notice */}
          <div className="rounded-xl border border-dashed border-[#DFE5DC] p-3 text-[11px] text-[#77817B] flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#426C5B] mt-0.5" />
            <span>
              <strong>Privacy Protection Active:</strong> Personal student names, phone numbers, and institution databases are strictly isolated and never transmitted to this public broadcast board.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
