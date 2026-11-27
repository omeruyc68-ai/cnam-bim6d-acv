"use client";

import React, { useState, useMemo } from "react";
import { CalculatedElement, LOT_SHORT_LABELS } from "@/lib/acv-engine";
import { Search, AlertCircle, CheckCircle2 } from "lucide-react";

interface AcvEngineTableProps {
  rows: CalculatedElement[];
}

export function AcvEngineTable({ rows }: AcvEngineTableProps) {
  const [search, setSearch] = useState("");
  const [lotFilter, setLotFilter] = useState("ALL");
  const [qaFilter, setQaFilter] = useState<"ALL" | "OK" | "ERR">("ALL");

  const lots = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => s.add(r.fdes?.lot_re2020 || r.lot_re2020));
    return Array.from(s).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const lot = r.fdes?.lot_re2020 || r.lot_re2020;
      if (lotFilter !== "ALL" && lot !== lotFilter) return false;
      if (qaFilter === "OK" && r.statut_qa !== "OK") return false;
      if (qaFilter === "ERR" && r.statut_qa === "OK") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${r.element_id} ${r.nom_type} ${r.materiau} ${r.id_inies || ""} ${r.niveau}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, lotFilter, qaFilter]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Moteur de calcul ACV — Élément par élément (03_Calcul_ACV)
          </h2>
          <p className="text-xs text-slate-500">
            {filtered.length} éléments affichés sur {rows.length} exportés depuis Revit
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher ID, matériau..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A]"
            />
          </div>
          <select
            value={lotFilter}
            onChange={(e) => setLotFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A]"
          >
            <option value="ALL">Tous les lots RE2020</option>
            {lots.map((l) => (
              <option key={l} value={l}>
                {LOT_SHORT_LABELS[l] || l}
              </option>
            ))}
          </select>
          <select
            value={qaFilter}
            onChange={(e) => setQaFilter(e.target.value as "ALL" | "OK" | "ERR")}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A]"
          >
            <option value="ALL">Tous statuts QA</option>
            <option value="OK">OK uniquement</option>
            <option value="ERR">Anomalies uniquement</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Element_ID</th>
              <th className="py-2.5 px-3 font-semibold">Cat. / Niv.</th>
              <th className="py-2.5 px-3 font-semibold">Nom Type</th>
              <th className="py-2.5 px-3 font-semibold">ID INIES</th>
              <th className="py-2.5 px-3 font-semibold">Lot RE2020</th>
              <th className="py-2.5 px-3 font-semibold text-right">Qté</th>
              <th className="py-2.5 px-3 font-semibold text-center">UF</th>
              <th className="py-2.5 px-3 font-semibold text-center">Renouv.</th>
              <th className="py-2.5 px-3 font-semibold text-right">Base (kg)</th>
              <th className="py-2.5 px-3 font-semibold text-right">Var. (kg)</th>
              <th className="py-2.5 px-3 font-semibold text-center">Statut QA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr
                key={r.element_id}
                className={`hover:bg-slate-50 ${
                  r.statut_qa !== "OK" ? "bg-red-50/40" : ""
                }`}
              >
                <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
                  {r.element_id}
                </td>
                <td className="py-2.5 px-3 text-slate-600">
                  {r.categorie_revit} · <span className="font-semibold">{r.niveau}</span>
                </td>
                <td className="py-2.5 px-3 font-medium text-slate-900">{r.nom_type}</td>
                <td className="py-2.5 px-3 font-mono text-slate-700">
                  {r.id_inies || <span className="text-[#C1002A] italic">Vide</span>}
                </td>
                <td className="py-2.5 px-3 text-slate-600">
                  {LOT_SHORT_LABELS[r.fdes?.lot_re2020 || r.lot_re2020] || r.lot_re2020}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {r.quantite_retenue.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-center font-mono">{r.uf}</td>
                <td className="py-2.5 px-3 text-center font-mono">
                  {r.nb_renouvellements > 0 ? `×${r.nb_renouvellements}` : "-"}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                  {r.statut_qa === "OK" ? r.impact_total_base.toFixed(1) : "-"}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                  {r.statut_qa === "OK" ? r.impact_total_variante.toFixed(1) : "-"}
                </td>
                <td className="py-2.5 px-3 text-center">
                  {r.statut_qa === "OK" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                      <CheckCircle2 className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1F3] text-[#C1002A] border border-[#FECDD6] font-bold text-[11px]">
                      <AlertCircle className="w-3 h-3" /> {r.statut_qa}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
