"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Printer,
  QrCode,
  ArrowLeft,
  Smartphone,
  ExternalLink,
  Sparkles,
  Share2,
  Copy,
  Check,
} from "lucide-react";
import { generateQRCodeSVG } from "@/lib/qr-code";

export default function DisplayQRPosterPage() {
  const [liveDomainUrl, setLiveDomainUrl] = useState("https://su2026.vercel.app/m");
  const LOCAL_WIFI_URL = "http://192.168.1.2:3000/m";

  const [liveUrl, setLiveUrl] = useState("");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const updateQR = async (url: string) => {
    setLiveUrl(url);
    const svg = await generateQRCodeSVG(url, 320);
    setQrSvg(svg);
  };

  useEffect(() => {
    const detectedUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/m`
        : "https://su2026.vercel.app/m";
    setLiveDomainUrl(detectedUrl);
    updateQR(detectedUrl);
  }, []);

  const handleUrlChange = (newUrl: string) => {
    updateQR(newUrl);
  };

  const handleCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(liveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 text-slate-900 print:bg-white print:p-0">
      {/* ========================================================================= */}
      {/* 1. TOP ACTION CONTROLS (HIDDEN DURING PRINT) */}
      {/* ========================================================================= */}
      <div className="max-w-2xl mx-auto mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/display/main"
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all"
            title="Back to Display"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <QrCode className="h-5 w-5 text-[#426C5B]" />
              <span>Mobile Live Board QR Poster</span>
            </h1>
            <p className="text-xs text-slate-500">
              Print and display across entrance gates, notice boards, and dining areas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 transition-all"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy URL"}</span>
          </button>

          <Link
            href="/m"
            target="_blank"
            className="px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Mobile View</span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-black text-white shadow-xs transition-all flex items-center gap-1.5"
          >
            <Printer className="h-4 w-4" />
            <span>Print A4 Poster</span>
          </button>
        </div>
      </div>

      {/* CUSTOM URL CONFIGURATION & PRESET BUTTONS */}
      <div className="max-w-2xl mx-auto mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-xs text-xs text-slate-700 space-y-3 print:hidden">
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <span className="font-bold shrink-0 text-slate-900">QR Target URL:</span>
          <input
            type="text"
            value={liveUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            className="flex-1 w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded font-mono text-xs focus:outline-hidden focus:ring-2 focus:ring-[#426C5B]"
            placeholder="https://your-vercel-domain.vercel.app/m"
          />
        </div>

        {/* 1-Click Preset Buttons */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
          <span className="font-semibold text-slate-400 uppercase text-[10px]">Quick Presets:</span>
          <button
            type="button"
            onClick={() => handleUrlChange(liveDomainUrl)}
            className={`px-2.5 py-1 rounded-md font-bold text-xs transition-all flex items-center gap-1 ${
              liveUrl === liveDomainUrl
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <span>🌐 Live Website URL (Current Domain)</span>
          </button>

          <button
            type="button"
            onClick={() => handleUrlChange(LOCAL_WIFI_URL)}
            className={`px-2.5 py-1 rounded-md font-bold text-xs transition-all flex items-center gap-1 ${
              liveUrl === LOCAL_WIFI_URL
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <span>📶 Local Wi-Fi IP (192.168.1.2)</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. PRINTABLE A4 POSTER CANVAS */}
      {/* ========================================================================= */}
      <div className="max-w-xl mx-auto bg-white border-4 border-[#800000] p-8 rounded-2xl shadow-xl text-center space-y-6 print:border-4 print:border-black print:p-6 print:shadow-none print:max-w-none print:w-full">
        {/* TRADITIONAL HEADER */}
        <div className="space-y-1.5 border-b-2 border-[#800000]/30 pb-4 print:border-black">
          <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-[#800000] text-xs font-black tracking-widest uppercase border border-amber-300 print:border-black print:bg-transparent print:text-black">
            ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్ • అమలాపురం
          </div>
          <h2 className="text-3xl font-black text-[#800000] font-telugu tracking-tight pt-1 print:text-black">
            భారతీయ సంస్కృతి ఉత్సవ్ — 2026
          </h2>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            December 17, 18, 19, 2026 • Cultural Festival
          </p>
        </div>

        {/* SCAN HEADLINE */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black tracking-wide border border-emerald-300 print:border-black print:bg-transparent print:text-black">
            <Smartphone className="h-3.5 w-3.5" />
            <span>మొబైల్ లైవ్ షెడ్యూల్ • LIVE STAGE TRACKER</span>
          </div>
          <h3 className="text-xl font-black text-slate-950 pt-1">
            Scan to View Live Stage Schedules & Results
          </h3>
          <p className="text-sm font-telugu font-bold text-slate-700">
            మీ మొబైల్ కెమెరాతో స్కాన్ చేసి ప్రత్యక్ష వేదిక సమాచారం చూడండి
          </p>
        </div>

        {/* QR CODE DISPLAY BOX */}
        <div className="p-4 bg-white border-2 border-slate-900 rounded-2xl inline-block shadow-sm mx-auto print:border-2 print:border-black">
          {qrSvg ? (
            <div
              dangerouslySetInnerHTML={{ __html: qrSvg }}
              className="mx-auto flex items-center justify-center"
            />
          ) : (
            <div className="w-64 h-64 bg-slate-100 flex items-center justify-center text-slate-400">
              Generating QR Code...
            </div>
          )}
        </div>

        {/* SCAN INSTRUCTIONS & FEATURES */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1 max-w-md mx-auto">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 print:bg-transparent print:border-black">
            <span className="font-black text-slate-900 block">🔴 Live Now</span>
            <span className="text-[10px] text-slate-500 block">Current Stage Events</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 print:bg-transparent print:border-black">
            <span className="font-black text-slate-900 block">⏳ Up Next</span>
            <span className="text-[10px] text-slate-500 block">Next Starting Slots</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 print:bg-transparent print:border-black">
            <span className="font-black text-slate-900 block">📅 Full Day</span>
            <span className="text-[10px] text-slate-500 block">Venue-Wise Agenda</span>
          </div>
        </div>

        {/* URL DISPLAY & HELP DESK FOOTER */}
        <div className="border-t-2 border-dashed border-slate-300 pt-4 space-y-1.5 text-xs text-slate-600 print:border-black">
          <p className="font-mono text-slate-800 font-bold break-all">
            Direct Link: <span className="underline">{liveUrl}</span>
          </p>
          <p className="text-[11px] text-slate-500">
            No App Download Required • Works on Any Mobile Browser (Jio / Airtel / 5G / Wi-Fi)
          </p>
          <div className="pt-2 text-[10px] text-slate-400 flex items-center justify-center gap-4">
            <span>Help Desk: 08856-231122</span>
            <span>•</span>
            <span>Coordinator: 9848011223</span>
          </div>
        </div>
      </div>
    </div>
  );
}
