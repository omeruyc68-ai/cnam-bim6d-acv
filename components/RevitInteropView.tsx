"use client";

import React, { useState, useRef } from "react";
import {
  AcvParameters,
  AcvSummary,
  FdesItem,
  ForfaitLot,
  Re2020Threshold,
  RevitElement,
  SyncLog,
} from "@/lib/acv-engine";
import {
  exportFullAcvWorkbook,
  ParsedExcelResult,
  parseRevitExcel,
} from "@/lib/excel-interop";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  History,
  RefreshCw,
  Save,
  Upload,
} from "lucide-react";

interface RevitInteropViewProps {
  summary: AcvSummary;
  params: AcvParameters;
  thresholds: Re2020Threshold[];
  forfaits: ForfaitLot[];
  fdesList: FdesItem[];
  syncLogs: SyncLog[];
  onRefreshData: () => Promise<void>;
}

export function RevitInteropView({
  summary,
  params,
  thresholds,
  forfaits,
  fdesList,
  syncLogs,
  onRefreshData,
}: RevitInteropViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedExcelResult | null>(null);
  const [uploadFilename, setUploadFilename] = useState<string>("");
  const [syncMode, setSyncMode] = useState<"upsert" | "replace">("upsert");
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );
  const [editingIds, setEditingIds] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [copiedApi, setCopiedApi] = useState(false);

  const anomalies = summary.rows.filter((r) => r.statut_qa !== "OK");

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setFeedback(null);
    try {
      const buf = await file.arrayBuffer();
      const res = parseRevitExcel(buf);
      if (res.elements.length === 0) {
        setFeedback({
          type: "err",
          msg: "Aucun Element_ID valide trouvé. Vérifiez les en-têtes (Element_ID, Categorie_Revit, Niveau, Nom_Type...).",
        });
        setParsed(null);
        return;
      }
      setParsed(res);
      setUploadFilename(file.name);
    } catch {
      setFeedback({
        type: "err",
        msg: "Impossible de lire ce fichier Excel/CSV.",
      });
    }
  };

  const handleConfirmSync = async () => {
    if (!parsed) return;
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/interop/revit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: syncMode,
          source: "excel_upload",
          filename: uploadFilename,
          elements: parsed.elements,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur synchronisation");
      await onRefreshData();
      setParsed(null);
      setFeedback({
        type: "ok",
        msg: `${json.synced_count} éléments synchronisés avec Supabase (${json.anomalies_count} anomalie(s) détectée(s)).`,
      });
    } catch (e) {
      setFeedback({
        type: "err",
        msg: e instanceof Error ? e.message : "Erreur réseau",
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleFixElement = async (elementId: number) => {
    const newId = editingIds[elementId];
    if (!newId) return;
    setSavingId(elementId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/elements/${elementId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_inies: newId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur mise à jour");
      await onRefreshData();
      setFeedback({
        type: "ok",
        msg: `Élément #${elementId} associé à ${newId} et enregistré dans Supabase.`,
      });
    } catch (e) {
      setFeedback({
        type: "err",
        msg: e instanceof Error ? e.message : "Erreur mise à jour",
      });
    } finally {
      setSavingId(null);
    }
  };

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

  const handleCopyApiUrl = () => {
    const url = `${window.location.origin}/api/interop/revit`;
    navigator.clipboard.writeText(url);
    setCopiedApi(true);
    setTimeout(() => setCopiedApi(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Banner Pipeline */}
      <div className="bg-[#0F172A] text-white rounded-xl p-6 shadow-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FECDD6]">
              Hub d’Interopérabilité Bidirectionnelle Revit ↔ Excel ↔ Site Web ↔ Supabase
            </span>
            <h2 className="font-display text-lg font-bold mt-1">
              Importez vos exports Revit/Excel, corrigez les anomalies et réexportez vers Dynamo
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-300">
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                1. Revit 3D (Element_ID)
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                2. Excel / SheetLink (.xlsx)
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-white/10 font-mono">
                3. Supabase ACV
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C1002A]" />
              <span className="px-2.5 py-1 rounded bg-[#C1002A] text-white font-mono font-semibold">
                4. Dynamo (04_Import_Revit)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                exportFullAcvWorkbook(summary, params, thresholds, forfaits, fdesList)
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C1002A] hover:bg-[#9E0022] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Télécharger Excel complet (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer border border-white/15"
            >
              <Download className="w-4 h-4" />
              CSV Dynamo
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl p-4 border text-xs font-semibold flex items-center gap-2.5 ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-[#C1002A]"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          {feedback.msg}
        </div>
      )}

      {/* Grid Import Excel + API REST Dynamo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dropzone Import Excel */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Importer un export Revit / Excel (.xlsx, .xls, .csv)
              </h3>
              <p className="text-xs text-slate-500">
                Lit automatiquement l’onglet <code className="font-mono">01_Export_Revit</code> ou la 1ère feuille Dynamo/SheetLink
              </p>
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-[#C1002A] rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-[#FFF1F3]/30"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
            <Upload className="w-7 h-7 text-[#C1002A] mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">
              Glissez-déposez votre fichier Excel ici ou cliquez pour parcourir
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Colonnes détectées : Element_ID, Categorie_Revit, Niveau, Nom_Type, Pset_ACV_ID_INIES, Surface_m2, Volume_m3, Nombre
            </p>
          </div>

          {parsed && (
            <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900">{uploadFilename}</span>{" "}
                  <span className="text-slate-500">
                    (onglet <code className="font-mono">{parsed.sheetUsed}</code> ·{" "}
                    <strong>{parsed.elements.length}</strong> éléments prêts)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="syncMode"
                      checked={syncMode === "upsert"}
                      onChange={() => setSyncMode("upsert")}
                    />
                    Fusionner (Upsert)
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="syncMode"
                      checked={syncMode === "replace"}
                      onChange={() => setSyncMode("replace")}
                    />
                    Remplacer tout
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setParsed(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleConfirmSync}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#C1002A] hover:bg-[#9E0022] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Synchronisation..." : "Synchroniser vers Supabase"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* API REST Dynamo + Historique Sync */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#C1002A]" />
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  API REST pour Dynamo / Python
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCopyApiUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {copiedApi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedApi ? "Copié" : "Copier URL"}
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-2">
              Endpoint JSON bidirectionnel (<code className="font-mono">GET</code> import Revit / <code className="font-mono">POST</code> export Revit) :
            </p>
            <div className="p-2.5 rounded-lg bg-[#0F172A] text-slate-100 font-mono text-[11px] overflow-x-auto">
              GET /api/interop/revit
              <br />
              POST /api/interop/revit
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-[#C1002A]" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Journal des synchronisations
              </h3>
            </div>
            {syncLogs.length === 0 ? (
              <p className="text-xs text-slate-500">
                Aucune synchronisation récente enregistrée.
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {syncLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {log.filename || log.source}
                      </span>
                      <p className="text-[11px] text-slate-500">{log.details}</p>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(log.created_at).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Alertes anomalies avec correction directe */}
      {anomalies.length > 0 && (
        <div className="bg-[#FFF1F3] border border-[#FECDD6] rounded-xl p-5 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#C1002A] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#C1002A]">
                {anomalies.length} anomalie(s) détectée(s) — Correction directe possible ici
              </h3>
              <p className="text-xs text-slate-700 mt-0.5">
                Associez directement une fiche FDES/INIES aux éléments ci-dessous : la mise à jour est sauvegardée dans Supabase et prête pour le réimport Revit.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {anomalies.map((a) => (
              <div
                key={a.element_id}
                className="bg-white rounded-lg border border-[#FECDD6] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <span className="font-mono font-bold text-[#C1002A]">
                    ID {a.element_id}
                  </span>{" "}
                  — <span className="font-semibold text-slate-900">{a.nom_type}</span>{" "}
                  <span className="text-slate-500">
                    ({a.categorie_revit} · {a.niveau})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={editingIds[a.element_id] || ""}
                    onChange={(e) =>
                      setEditingIds((prev) => ({
                        ...prev,
                        [a.element_id]: e.target.value,
                      }))
                    }
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#C1002A] max-w-[260px]"
                  >
                    <option value="">-- Choisir une fiche FDES/INIES --</option>
                    {fdesList.map((f) => (
                      <option key={f.id_inies} value={f.id_inies}>
                        {f.id_inies} · {f.nom_produit}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!editingIds[a.element_id] || savingId === a.element_id}
                    onClick={() => handleFixElement(a.element_id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C1002A] hover:bg-[#9E0022] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingId === a.element_id ? "..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            ))}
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
