"use client";

import React from "react";
import { AcvSummary, Re2020Threshold } from "@/lib/acv-engine";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  Flame,
  Hammer,
  Layers,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";

interface ExecutiveDashboardProps {
  summary: AcvSummary;
  thresholds: Re2020Threshold[];
  palier: string;
  onNavigateInterop: () => void;
}

const QUALITY_COLORS: Record<string, string> = {
  "FDES Individuelle": "#C1002A",
  "FDES Collective": "#0F172A",
  PEP: "#D97706",
  DED: "#64748B",
};

export function ExecutiveDashboard({
  summary,
  thresholds,
  palier,
  onNavigateInterop,
}: ExecutiveDashboardProps) {
  // Chart 1 data: Base & Variante vs 4 seuils
  const comparisonData = [
    {
      name: "Projet (Base)",
      valeur: Number(summary.icConstructionBase.toFixed(1)),
      fill: "#0F172A",
    },
    {
      name: "Variante Opt.",
      valeur: Number(summary.icConstructionVariante.toFixed(1)),
      fill: "#059669",
    },
    ...thresholds.map((t) => ({
      name: `Seuil ${t.palier}`,
      valeur: Number(t.seuil_kg_co2_m2),
      fill: t.palier === palier ? "#C1002A" : "#CBD5E1",
    })),
  ];

  // Chart 2 data: non-zero lots
  const lotChartData = summary.lotBreakdown
    .filter((l) => l.impactBaseM2 !== 0 || l.impactVarianteM2 !== 0)
    .map((l) => ({
      name: l.shortLabel,
      Base: Number(l.impactBaseM2.toFixed(1)),
      Variante: Number(l.impactVarianteM2.toFixed(1)),
    }));

  // Chart 3 data: quality breakdown
  const qualityChartData = summary.qualityBreakdown
    .filter((q) => q.count > 0)
    .map((q) => ({
      name: q.type,
      value: q.count,
      pct: Number(q.pct.toFixed(1)),
    }));

  return (
    <div className="space-y-6">
      {/* ── RANGÉE 1 : 5 CARTES KPI ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#0F172A]" />
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Ic_composants (Base)</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {summary.icComposantsBase.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">kg éq. CO₂/m²</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Dont {summary.icForfaits.toFixed(0)} kg/m² forfaits lots 8–13
          </p>
        </div>

        {/* KPI 2 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-slate-400" />
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Ic_chantier</span>
            <Hammer className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {summary.icChantier.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">kg éq. CO₂/m²</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Forfait réglementaire chantier
          </p>
        </div>

        {/* KPI 3 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#C1002A]" />
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Ic_construction (Base)</span>
            <ShieldCheck className="w-4 h-4 text-[#C1002A]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {summary.icConstructionBase.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">kg éq. CO₂/m²</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                summary.conforme
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-red-50 text-[#C1002A] border border-red-200"
              }`}
            >
              {summary.conforme ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> CONFORME {palier}
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3" /> NON CONFORME
                </>
              )}
            </span>
            <span className="text-[11px] text-slate-500 font-mono">
              (≤ {summary.seuilCible})
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-600" />
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Variante Optimisée</span>
            <TrendingDown className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {summary.icConstructionVariante.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">kg éq. CO₂/m²</span>
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <ArrowDownRight className="w-3.5 h-3.5" />
            -{summary.gainCarboneM2.toFixed(1)} kg/m² (-{summary.gainCarbonePct.toFixed(1)}%)
          </div>
        </div>

        {/* KPI 5 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Empreinte Totale</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {summary.empreinteTotaleTonnes.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">t éq. CO₂</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Bilan global sur 50 ans (Base)
          </p>
        </div>
      </section>

      {/* ── RANGÉE 2 : GRAPHIQUES PRINCIPAUX ── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Graphique 1 : Ic_construction vs Seuils RE2020 */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Ic_construction vs Seuils réglementaires RE2020
              </h2>
              <p className="text-xs text-slate-500">
                Comparaison Base / Variante face aux 4 paliers (Logements collectifs)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#FFF1F3] text-[#C1002A] text-xs font-semibold border border-[#FECDD6]">
              Cible : {summary.seuilCible} kg/m²
            </span>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 820]}
                />
                <Tooltip
                  formatter={(value) => [`${value} kg éq. CO₂/m²`, "Impact"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={summary.seuilCible}
                  stroke="#C1002A"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
                <Bar dataKey="valeur" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {comparisonData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graphique 2 : Impact Carbone par Lot RE2020 */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Poids carbone par Lot RE2020 (kg éq. CO₂/m²)
              </h2>
              <p className="text-xs text-slate-500">
                Scénario Base vs Variante Optimisée (hors lots à 0)
              </p>
            </div>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={lotChartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  axisLine={{ stroke: "#CBD5E1" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 11, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value} kg éq. CO₂/m²`]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Base" fill="#0F172A" radius={[0, 4, 4, 0]} barSize={10} />
                <Bar dataKey="Variante" fill="#059669" radius={[0, 4, 4, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* ── RANGÉE 3 : TABLEAU LOTS + QUALITÉ DONNÉES + INTEROP REVIT ── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tableau A : 13 Lots RE2020 */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Répartition détaillée par Lot RE2020 (Lots 1 à 13)
              </h2>
              <p className="text-xs text-slate-500">
                Nomenclature officielle du cours — Calcul dynamique sur S_ref
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Lot RE2020</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Base (kg/m²)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Part (%)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Var. (kg/m²)</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.lotBreakdown.map((l) => (
                  <tr key={l.lot} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-800 text-xs sm:text-sm">
                          {l.shortLabel}
                        </span>
                        {l.isForfait && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-500">
                            Forfait
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm tabular-nums text-slate-800">
                      {l.impactBaseM2.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-[#C1002A] rounded-full"
                            style={{ width: `${Math.min(Math.max(l.partPct, 0), 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-600 w-11 text-right">
                          {l.partPct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm tabular-nums text-emerald-700">
                      {l.impactVarianteM2.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs sm:text-sm tabular-nums font-semibold text-emerald-700">
                      {l.gainM2 > 0 ? `-${l.gainM2.toFixed(1)}` : "0.0"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Colonne Droite : Qualité des données + Interop Revit */}
        <div className="lg:col-span-4 space-y-6">
          {/* Qualité des données */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Qualité des données (Priorité RE2020)
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Répartition par type de fiche environnementale
            </p>
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={qualityChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={3}
                  >
                    {qualityChartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={QUALITY_COLORS[entry.name] || "#94A3B8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} éléments (${item.payload.pct}% du bilan)`,
                      item.payload.name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {summary.qualityBreakdown.map((q) => (
                <div key={q.type} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: QUALITY_COLORS[q.type] || "#94A3B8" }}
                    />
                    <span className="font-medium text-slate-700">{q.type}</span>
                  </div>
                  <span className="font-mono text-slate-600">
                    {q.count} él. ({q.pct.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Contrôle Interopérabilité Revit */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Contrôle Interopérabilité Revit
              </h2>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {summary.interop.completenessPct.toFixed(1)}% OK
              </span>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Éléments exportés (Revit)</span>
                <span className="font-mono font-bold text-slate-900">
                  {summary.interop.total}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Prêts pour import Dynamo</span>
                <span className="font-mono font-bold text-emerald-700">
                  {summary.interop.ready}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-slate-600">Anomalies (ID INIES manquant)</span>
                <span className="font-mono font-bold text-[#C1002A]">
                  {summary.interop.missingId + summary.interop.missingFdes}
                </span>
              </div>
            </div>
            {summary.interop.missingId + summary.interop.missingFdes > 0 && (
              <button
                type="button"
                onClick={onNavigateInterop}
                className="mt-4 w-full py-2 px-3 rounded-lg bg-[#FFF1F3] hover:bg-[#FFE4E8] border border-[#FECDD6] text-[#C1002A] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                Voir les {summary.interop.missingId + summary.interop.missingFdes} anomalies à corriger
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
