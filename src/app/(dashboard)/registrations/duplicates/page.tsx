"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  Building2,
  Trophy,
  User,
  ShieldCheck,
  RefreshCw,
  Info,
  ArrowRight,
} from "lucide-react";
import {
  checkDuplicateRegistrationAction,
  getCompetitionsAction,
} from "@/lib/registrations/actions";
import { Competition, DuplicateCheckResult } from "@/types/registration";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import { InstitutionWithBranches } from "@/types/institution";
import { getClassesAction } from "@/lib/students/actions";
import { ClassGrade } from "@/types/student";

export default function DuplicateRegistrationAuditPage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [classes, setClasses] = useState<ClassGrade[]>([]);

  // Interactive Test State
  const [testStudentName, setTestStudentName] = useState("");
  const [testInstitutionId, setTestInstitutionId] = useState("");
  const [testClassName, setTestClassName] = useState("");
  const [testCompetitionId, setTestCompetitionId] = useState("");

  const [testResult, setTestResult] = useState<DuplicateCheckResult | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    async function loadData() {
      const [comps, cls, instRes] = await Promise.all([
        getCompetitionsAction(),
        getClassesAction(),
        getInstitutionsAction({ limit: 500 }),
      ]);
      setCompetitions(comps);
      setClasses(cls);
      const loadedInsts = instRes.institutions || [];
      setInstitutions(loadedInsts);
      if (loadedInsts.length > 0) setTestInstitutionId(loadedInsts[0].id);
      if (cls.length > 0) setTestClassName(cls[0].class_name);
      if (comps.length > 0) setTestCompetitionId(comps[0].id);
    }
    loadData();
  }, []);

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTesting(true);

    try {
      const res = await checkDuplicateRegistrationAction({
        studentName: testStudentName,
        institutionId: testInstitutionId,
        className: testClassName,
        competitionId: testCompetitionId,
      });
      setTestResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Duplicate Registration Detection Engine
            </h1>
            <p className="text-sm text-slate-500">
              Deterministic 4-point matching algorithm protecting competition integrity without blocking multi-event entries.
            </p>
          </div>
        </div>

        <Link
          href="/registrations"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50"
        >
          Back to Directory
        </Link>
      </div>

      {/* CORE SPECIFICATION EXPLAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-base border-b pb-3">
          <Info className="h-5 w-5 text-[#829B91]" />
          Strict 4-Point Duplicate Rule Specification
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1">1. Student Name</span>
            <p className="text-slate-600">Normalized trimmed lowercase string comparison.</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1">2. Institution ID</span>
            <p className="text-slate-600">Exact UUID match against master institutions.</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1">3. Class / Grade</span>
            <p className="text-slate-600">Grade classification must match exactly.</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900 block mb-1">4. Competition Name</span>
            <p className="text-slate-600">Target competition event ID must match.</p>
          </div>
        </div>

        {/* ALLOWED SCENARIOS TABLE */}
        <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-700 uppercase border-b">
              <tr>
                <th className="py-2.5 px-3">Scenario</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Institution</th>
                <th className="py-2.5 px-3">Class</th>
                <th className="py-2.5 px-3">Competition</th>
                <th className="py-2.5 px-3">System Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-rose-50/50">
                <td className="py-2.5 px-3 font-bold text-rose-800">Duplicate Collision</td>
                <td className="py-2.5 px-3">Aarav Sharma</td>
                <td className="py-2.5 px-3">Sri Sathya Sai</td>
                <td className="py-2.5 px-3">10th Grade</td>
                <td className="py-2.5 px-3">Bhagavad Gita</td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800">
                    BLOCKED (Warning)
                  </span>
                </td>
              </tr>
              <tr className="bg-emerald-50/50">
                <td className="py-2.5 px-3 font-bold text-emerald-800">Multi-Competition (Allowed)</td>
                <td className="py-2.5 px-3">Aarav Sharma</td>
                <td className="py-2.5 px-3">Sri Sathya Sai</td>
                <td className="py-2.5 px-3">10th Grade</td>
                <td className="py-2.5 px-3">Harathi Paatalu & Lali Patalu</td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                    ACCEPTED
                  </span>
                </td>
              </tr>
              <tr className="bg-emerald-50/50">
                <td className="py-2.5 px-3 font-bold text-emerald-800">Same Name, Different School</td>
                <td className="py-2.5 px-3">Aarav Sharma</td>
                <td className="py-2.5 px-3">Timpany School</td>
                <td className="py-2.5 px-3">10th Grade</td>
                <td className="py-2.5 px-3">Bhagavad Gita</td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                    ACCEPTED
                  </span>
                </td>
              </tr>
              <tr className="bg-emerald-50/50">
                <td className="py-2.5 px-3 font-bold text-emerald-800">Same Name, Different Grade</td>
                <td className="py-2.5 px-3">Aarav Sharma</td>
                <td className="py-2.5 px-3">Sri Sathya Sai</td>
                <td className="py-2.5 px-3">9th Grade</td>
                <td className="py-2.5 px-3">Bhagavad Gita</td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                    ACCEPTED
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* INTERACTIVE DUPLICATE ENGINE TESTER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-base border-b pb-3">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          Interactive Duplicate Detection Sandbox
        </div>

        <form onSubmit={handleRunTest} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Student Name:
            </label>
            <input
              type="text"
              value={testStudentName}
              onChange={(e) => setTestStudentName(e.target.value)}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Institution:
            </label>
            <select
              value={testInstitutionId}
              onChange={(e) => setTestInstitutionId(e.target.value)}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.institution_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Class / Grade:
            </label>
            <select
              value={testClassName}
              onChange={(e) => setTestClassName(e.target.value)}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.class_name}>
                  {c.class_name} ({c.institution_type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Competition Event:
            </label>
            <select
              value={testCompetitionId}
              onChange={(e) => setTestCompetitionId(e.target.value)}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.competition_code}: {c.name_english}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 pt-2">
            <button
              type="submit"
              disabled={isTesting}
              className="px-5 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-2"
            >
              {isTesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Run 4-Point Duplicate Evaluation
            </button>
          </div>
        </form>

        {/* TEST RESULT DISPLAY */}
        {testResult && (
          <div
            className={`p-4 rounded-xl border mt-4 ${
              testResult.isDuplicate
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm mb-1">
              {testResult.isDuplicate ? (
                <>
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                  DUPLICATE REGISTRATION DETECTED!
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  VALID REGISTRATION (NO COLLISION)
                </>
              )}
            </div>

            <p className="text-xs">
              {testResult.isDuplicate
                ? testResult.message
                : `Student "${testStudentName}" is eligible to register for this competition. No duplicate match found across all 4 parameters.`}
            </p>

            {testResult.isDuplicate && testResult.matchedRegistration && (
              <div className="mt-2 pt-2 border-t border-rose-200 flex items-center justify-between text-xs font-mono">
                <span>Existing Registration: {testResult.matchedRegistration.registration_code}</span>
                <Link
                  href={`/registrations/${testResult.matchedRegistration.id}`}
                  target="_blank"
                  className="font-bold underline text-rose-800"
                >
                  View Existing Dossier →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
