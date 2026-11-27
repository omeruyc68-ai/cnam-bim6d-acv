"use client";

import React from "react";
import { AcvParameters, Re2020Threshold } from "@/lib/acv-engine";
import {
  Building2,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  RefreshCw,
} from "lucide-react";

export type TabKey = "dashboard" | "engine" | "fdes" | "interop";

interface CnamHeaderProps {
  params: AcvParameters;
  thresholds: Re2020Threshold[];
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  palier: string;
  onPalierChange: (p: string) => void;
  inclureForfaits: boolean;
  onToggleForfaits: () => void;
  totalElements: number;
  anomaliesCount: number;
}

export function CnamHeader({
  params,
  thresholds,
  activeTab,
  onTabChange,
  palier,
  onPalierChange,
  inclureForfaits,
  onToggleForfaits,
  totalElements,
  anomaliesCount,
}: CnamHeaderProps) {
  const tabs: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      key: "dashboard",
      label: "Vue Exécutive",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: "engine",
      label: "Moteur ACV",
      icon: <Layers className="w-4 h-4" />,
      badge: totalElements,
    },
    {
      key: "fdes",
      label: "Base FDES / INIES",
      icon: <Database className="w-4 h-4" />,
    },
    {
      key: "interop",
      label: "Flux Revit ↔ Dynamo",
      icon: <RefreshCw className="w-4 h-4" />,
      badge: anomaliesCount > 0 ? anomaliesCount : undefined,
    },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Liseré officiel Rouge CNAM */}
      <div className="h-1.5 w-full bg-[#C1002A]" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Identité CNAM + Projet + Statut Supabase */}
        <div className="py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            {/* Monogramme CNAM */}
            <div className="shrink-0 w-12 h-12 rounded-xl bg-[#C1002A] flex flex-col items-center justify-center text-white shadow-sm">
              <span className="font-display font-extrabold text-sm tracking-tight leading-none">
                cnam
              </span>
              <span className="text-[9px] font-medium opacity-85 mt-0.5 tracking-wider">
                BIM 6D
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C1002A]">
                  Conservatoire national des arts et métiers
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs text-slate-500 font-medium">
                  {params.revision} · {params.author}
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-0.5">
                {params.project_name} — Étude ACV & Conformité RE2020
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  {params.typology}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                  Zone {params.climate_zone}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono font-medium">
                  S_ref = {Number(params.s_ref).toLocaleString("fr-FR")} m²
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                  Durée de vie : {params.duree_vie_ref} ans
                </span>
              </div>
            </div>
          </div>

          {/* Contrôles interactifs droite */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Badge Supabase live */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Connecté Supabase
            </div>

            {/* Toggle Forfaits Lots Techniques */}
            <button
              type="button"
              onClick={onToggleForfaits}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                inclureForfaits
                  ? "bg-[#FFF1F3] border-[#FECDD6] text-[#C1002A]"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
              title="Inclure ou exclure les forfaits des lots techniques 8 à 13 non modélisés en 3D"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Forfaits Lots 8–13 : {inclureForfaits ? "Inclus (+80 kg/m²)" : "Exclus"}
            </button>

            {/* Sélecteur Palier RE2020 */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 px-2 hidden sm:inline">
                Palier :
              </span>
              {thresholds.map((t) => {
                const active = palier === t.palier;
                return (
                  <button
                    key={t.palier}
                    type="button"
                    onClick={() => onPalierChange(t.palier)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-[#C1002A] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {t.palier}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto pb-0 -mb-px">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "border-[#C1002A] text-[#C1002A]"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded-full ${
                      tab.key === "interop"
                        ? "bg-[#FFF1F3] text-[#C1002A] border border-[#FECDD6]"
                        : isActive
                        ? "bg-[#C1002A] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
