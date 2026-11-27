"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  AcvParameters,
  FdesItem,
  ForfaitLot,
  Re2020Threshold,
  RevitElement,
  SyncLog,
  computeAcv,
} from "@/lib/acv-engine";
import { supabase } from "@/lib/supabase";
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
  syncLogs: SyncLog[];
}

export function DashboardClient({
  params: initialParams,
  thresholds,
  forfaits,
  fdesList,
  elements: initialElements,
  syncLogs: initialLogs,
}: DashboardClientProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [params, setParams] = useState<AcvParameters>(initialParams);
  const [elements, setElements] = useState<RevitElement[]>(initialElements);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>(initialLogs);
  const [palier, setPalier] = useState<string>(initialParams.palier_cible || "2022-2024");
  const [inclureForfaits, setInclureForfaits] = useState<boolean>(
    initialParams.inclure_forfaits
  );

  const handleRefreshData = useCallback(async () => {
    const [elRes, logRes, paramRes] = await Promise.all([
      supabase.from("revit_elements").select("*").order("element_id"),
      supabase
        .from("sync_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase.from("acv_parameters").select("*").eq("id", 1).single(),
    ]);
    if (elRes.data) setElements(elRes.data);
    if (logRes.data) setSyncLogs(logRes.data);
    if (paramRes.data) setParams(paramRes.data);
  }, []);

  const handlePalierChange = async (newPalier: string) => {
    setPalier(newPalier);
    await fetch("/api/parameters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ palier_cible: newPalier }),
    });
  };

  const handleToggleForfaits = async () => {
    const next = !inclureForfaits;
    setInclureForfaits(next);
    await fetch("/api/parameters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inclure_forfaits: next }),
    });
  };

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
        onPalierChange={handlePalierChange}
        inclureForfaits={inclureForfaits}
        onToggleForfaits={handleToggleForfaits}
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
        {activeTab === "interop" && (
          <RevitInteropView
            summary={summary}
            params={params}
            thresholds={thresholds}
            forfaits={forfaits}
            fdesList={fdesList}
            syncLogs={syncLogs}
            onRefreshData={handleRefreshData}
          />
        )}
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
            Interopérabilité Revit ↔ Excel ↔ Supabase · Conforme méthodologie RE2020
          </div>
        </div>
      </footer>
    </div>
  );
}
