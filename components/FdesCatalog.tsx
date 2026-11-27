"use client";

import React, { useState } from "react";
import { FdesItem, LOT_SHORT_LABELS } from "@/lib/acv-engine";
import { ExternalLink, Leaf, Search } from "lucide-react";

interface FdesCatalogProps {
  fdesList: FdesItem[];
}

export function FdesCatalog({ fdesList }: FdesCatalogProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const filtered = fdesList.filter((f) => {
    if (typeFilter !== "ALL" && f.type_donnee !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        f.id_inies.toLowerCase().includes(q) ||
        f.nom_produit.toLowerCase().includes(q) ||
        (f.description_variante || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Bibliothèque environnementale INIES (02_Base_FDES)
          </h2>
          <p className="text-xs text-slate-500">
            {filtered.length} fiches environnementales — Base vs Variante bas-carbone
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher fiche ou variante..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A]"
          >
            <option value="ALL">Tous types de données</option>
            <option value="FDES Individuelle">FDES Individuelle</option>
            <option value="FDES Collective">FDES Collective</option>
            <option value="PEP">PEP</option>
            <option value="DED">DED</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 font-semibold">ID INIES</th>
              <th className="py-2.5 px-3 font-semibold">Nom Produit FDES</th>
              <th className="py-2.5 px-3 font-semibold">Type</th>
              <th className="py-2.5 px-3 font-semibold">Lot RE2020</th>
              <th className="py-2.5 px-3 font-semibold text-center">UF</th>
              <th className="py-2.5 px-3 font-semibold text-center">DVE</th>
              <th className="py-2.5 px-3 font-semibold text-right">Base (/UF)</th>
              <th className="py-2.5 px-3 font-semibold text-right">Variante (/UF)</th>
              <th className="py-2.5 px-3 font-semibold">Variante Bas-Carbone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((f) => {
              const isBiogenic = Number(f.impact_base) < 0;
              return (
                <tr key={f.id_inies} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#C1002A]">
                    {f.id_inies}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    <div className="flex items-center gap-1.5">
                      {f.nom_produit}
                      {isBiogenic && (
                        <span
                          title="Stockage carbone biogénique"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold"
                        >
                          <Leaf className="w-3 h-3" /> Biogénique
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                      {f.type_donnee}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {LOT_SHORT_LABELS[f.lot_re2020] || f.lot_re2020}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">{f.unite_fonctionnelle}</td>
                  <td className="py-2.5 px-3 text-center font-mono">{f.dve_ans} ans</td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                      isBiogenic ? "text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {Number(f.impact_base).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {Number(f.impact_variante).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <span>{f.description_variante}</span>
                      {f.lien_inies && (
                        <a
                          href={f.lien_inies}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-400 hover:text-[#C1002A]"
                          title="Ouvrir Base INIES"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
