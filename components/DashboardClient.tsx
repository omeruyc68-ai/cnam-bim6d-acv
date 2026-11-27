"use client";

import React, { useState, useMemo } from "react";
import {
  AcvParameters,
  FdesItem,
  ForfaitLot,
  Re2020Threshold,
  RevitElement,
  computeAcv,
} from "@/lib/acv-engine";
import { CnamHeader, TabKey } from "./CnamHeader";
import { ExecutiveDashboard } from "./ExecutiveDashboard";
import { AcvEngineTable } from "./AcvEngineTable";
import { FdesCatalog } from "./FdesCatalog";
import { RevitInteropView } from "./RevitInteropView";

interface DashboardClientProps {
  params: AcvParameters;
  thresholds: Re2020Threshold[];
  forfaits: ForfaitLot[];
  fdesList: FdesItem[];
  elements: RevitElement[];
}

export function DashboardClient({
  params,
  thresholds,
  forfaits,
  fdesList,
  elements,
}: DashboardClientProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [palier, setPalier] = useState<string>(params.palier_cible || "2022-2024");
  const [inclureForfaits, setInclureForfaits] = useState<boolean>(params.inclure_forfaits);

  const summary = useMemo(
    () =>
      computeAcv(
        elements,
        fdesList,
        params,
        thresholds,
        forfaits,
        palier,
        inclureForfaits
      ),
    [elements, fdesList, params, thresholds, forfaits, palier, inclureForfaits]
  );

  const anomaliesCount = summary.interop.missingId + summary.interop.missingFdes;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <CnamHeader
        params={params}
        thresholds={thresholds}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        palier={palier}
        onPalierChange={setPalier}
        inclureForfaits={inclureForfaits}
        onToggleForfaits={() => setInclureForfaits((v) => !v)}
        totalElements={elements.length}
        anomaliesCount={anomaliesCount}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === "dashboard" && (
          <ExecutiveDashboard
            summary={summary}
            thresholds={thresholds}
            palier={palier}
            onNavigateInterop={() => setActiveTab("interop")}
          />
        )}
        {activeTab === "engine" && <AcvEngineTable rows={summary.rows} />}
        {activeTab === "fdes" && <FdesCatalog fdesList={fdesList} />}
        {activeTab === "interop" && <RevitInteropView summary={summary} />}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C1002A]" />
            <span className="font-semibold text-slate-700">
              CNAM · Projet USCN6 — BIM 6D & 7D
            </span>
            <span>· Réalisé par {params.author}</span>
          </div>
          <div>
            Données persistées sur Supabase (eu-west-3) · Conforme méthodologie RE2020
          </div>
        </div>
      </footer>
    </div>
  );
}
