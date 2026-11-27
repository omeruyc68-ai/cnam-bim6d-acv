"use client";

import React from "react";
import { AcvSummary } from "@/lib/acv-engine";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  RefreshCw,
} from "lucide-react";

interface RevitInteropViewProps {
  summary: AcvSummary;
}

export function RevitInteropView({ summary }: RevitInteropViewProps) {
  const anomalies = summary.rows.filter((r) => r.statut_qa !== "OK");

  const handleDownloadCsv = () => {
    const headers = [
      "Element_ID",
      "Pset_ACV_Lot_RE2020",
      "Pset_ACV_ID_INIES",
      "Pset_ACV_Nom_FDES",
      "Pset_ACV_Type_Donnee",
      "Pset_ACV_DVE_ans",
      "Pset_ACV_Impact_CO2_kg",
      "Pset_ACV_Statut_Sync",
    ];
    const csvRows = [
      headers.join(";"),
      ...summary.rows.map((r) =>
        [
          r.element_id,
          `"${r.fdes?.lot_re2020 || r.lot_re2020}"`,
          r.id_inies || "ID A SAISIR",
          `"${r.fdes?.nom_produit || ""}"`,
          `"${r.fdes?.type_donnee || ""}"`,
          r.dve_ans ?? "",
          r.statut_qa === "OK" ? r.impact_total_base.toFixed(1) : "",
          r.statut_sync,
        ].join(";")
      ),
    ];
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "04_Import_Revit_Dynamo.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Workflow banner */}
      <div className="bg-[#0F172A] text-white rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FECDD6]">
              Interopérabilité Bidirectionnelle Revit ↔ Dynamo ↔ Excel / Supabase
            </span>
            <h2 className="font-display text-lg font-bold mt-1">
              Flux sortant prêt pour réinjection dans les paramètres partagés (Pset_ACV_*)
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-300">
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                1. Revit 3D (Element_ID)
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                2. 01_Export_Revit
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                3. Calcul ACV RE2020
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-[#C1002A] text-white font-mono font-semibold">
                4. Dynamo Element.ById
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C1002A] hover:bg-[#9E0022] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4" />
            Exporter CSV pour Dynamo (04_Import_Revit)
          </button>
        </div>
      </div>

      {/* Alertes anomalies */}
      {anomalies.length > 0 && (
        <div className="bg-[#FFF1F3] border border-[#FECDD6] rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#C1002A] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#C1002A]">
              {anomalies.length} anomalies détectées — Action requise dans Revit
            </h3>
            <p className="text-xs text-slate-700 mt-1">
              Les éléments suivants n’ont pas de paramètre <code className="font-mono font-semibold">Pset_ACV_ID_INIES</code> renseigné. Renseignez l’identifiant INIES avant la synchronisation finale.
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              {anomalies.map((a) => (
                <span
                  key={a.element_id}
                  className="px-2.5 py-1 rounded-md bg-white border border-[#FECDD6] text-xs font-mono text-[#C1002A] font-semibold"
                >
                  ID {a.element_id} — {a.nom_type} ({a.niveau})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Table 04_Import_Revit */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#C1002A]" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Table de synchronisation (04_Import_Revit)
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {summary.interop.ready} prêts / {summary.interop.total} total
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Element_ID</th>
                <th className="py-2.5 px-3 font-semibold">Pset_ACV_Lot_RE2020</th>
                <th className="py-2.5 px-3 font-semibold">Pset_ACV_ID_INIES</th>
                <th className="py-2.5 px-3 font-semibold">Pset_ACV_Nom_FDES</th>
                <th className="py-2.5 px-3 font-semibold">Type Donnée</th>
                <th className="py-2.5 px-3 font-semibold text-center">DVE (ans)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Impact 50 ans (kg)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Statut Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.rows.map((r) => {
                const isErr = r.statut_sync !== "PRET POUR IMPORT";
                return (
                  <tr key={r.element_id} className={isErr ? "bg-red-50/50" : "hover:bg-slate-50"}>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {r.element_id}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 truncate max-w-[220px]">
                      {r.fdes?.lot_re2020 || r.lot_re2020}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold">
                      {r.id_inies ? (
                        r.id_inies
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[#C1002A] text-white text-[10px]">
                          ID A SAISIR
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800">{r.fdes?.nom_produit || "-"}</td>
                    <td className="py-2.5 px-3 text-slate-600">{r.fdes?.type_donnee || "-"}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{r.dve_ans ?? "-"}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {r.statut_qa === "OK" ? r.impact_total_base.toFixed(1) : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {isErr ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C1002A] text-white font-bold text-[10px]">
                          A CORRIGER
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" /> PRET POUR IMPORT
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
