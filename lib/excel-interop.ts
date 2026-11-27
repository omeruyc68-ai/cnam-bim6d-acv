import * as XLSX from "xlsx";
import {
  AcvParameters,
  AcvSummary,
  FdesItem,
  ForfaitLot,
  Re2020Threshold,
  RevitElement,
} from "./acv-engine";

export interface ParsedExcelResult {
  sheetUsed: string;
  elements: RevitElement[];
  warnings: string[];
}

function normalizeHeader(h: string): string {
  return String(h || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function pickField(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const normCand = normalizeHeader(cand);
    const match = keys.find((k) => normalizeHeader(k) === normCand);
    if (match !== undefined) return row[match];
  }
  return undefined;
}

/**
 * Parse un fichier Excel (.xlsx/.xls/.csv) issu de 01_Export_Revit, Dynamo ou DiRoots SheetLink
 */
export function parseRevitExcel(buffer: ArrayBuffer): ParsedExcelResult {
  const wb = XLSX.read(buffer, { type: "array" });
  const targetSheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes("01_export")) ||
    wb.SheetNames.find((n) => n.toLowerCase().includes("export")) ||
    wb.SheetNames[0];

  const ws = wb.Sheets[targetSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    defval: "",
  });

  const elements: RevitElement[] = [];
  const warnings: string[] = [];

  rawRows.forEach((row, idx) => {
    const rawId = pickField(row, ["Element_ID", "ElementId", "Id", "ID Revit"]);
    const eid = Number(rawId);
    if (!Number.isInteger(eid) || eid <= 0) {
      if (String(rawId).trim() !== "") {
        warnings.push(`Ligne ${idx + 2} ignorée : Element_ID invalide (${rawId})`);
      }
      return;
    }

    const cat = String(
      pickField(row, ["Categorie_Revit", "Categorie", "Category"]) || "Murs"
    ).trim();
    const niv = String(
      pickField(row, ["Niveau", "Level", "Etage"]) || "RDC"
    ).trim();
    const nomType = String(
      pickField(row, ["Nom_Type", "Type", "Family and Type", "Nom"]) || "Élément Revit"
    ).trim();
    const mat = String(
      pickField(row, ["Materiau", "Material", "Matériau"]) || "Non défini"
    ).trim();
    const lot = String(
      pickField(row, ["Pset_ACV_Lot_RE2020", "Lot_RE2020", "Lot"]) ||
        "3. Superstructure - Maçonnerie"
    ).trim();
    const rawInies = pickField(row, [
      "Pset_ACV_ID_INIES",
      "ID_INIES",
      "INIES",
    ]);
    const idInies =
      rawInies !== undefined && String(rawInies).trim() !== "" && String(rawInies).trim() !== "ID A SAISIR"
        ? String(rawInies).trim()
        : null;

    const surface = Math.max(
      0,
      Number(pickField(row, ["Surface_m2", "Surface", "Area"])) || 0
    );
    const volume = Math.max(
      0,
      Number(pickField(row, ["Volume_m3", "Volume"])) || 0
    );
    const nombre = Math.max(
      0,
      Math.round(Number(pickField(row, ["Nombre", "Count", "Quantite"])) || 1)
    );

    elements.push({
      element_id: eid,
      categorie_revit: cat,
      niveau: niv,
      nom_type: nomType,
      materiau: mat,
      lot_re2020: lot,
      id_inies: idInies,
      surface_m2: surface,
      volume_m3: volume,
      nombre,
    });
  });

  return { sheetUsed: targetSheetName, elements, warnings };
}

/**
 * Génère et télécharge un classeur Excel (.xlsx) complet compatible Revit / Dynamo
 */
export function exportFullAcvWorkbook(
  summary: AcvSummary,
  params: AcvParameters,
  thresholds: Re2020Threshold[],
  forfaits: ForfaitLot[],
  fdesList: FdesItem[]
) {
  const wb = XLSX.utils.book_new();

  // 00_Parametres_RE2020
  const paramsRows = [
    ["Paramètre", "Valeur"],
    ["Projet", params.project_name],
    ["Auteur", params.author],
    ["Révision", params.revision],
    ["Typologie", params.typology],
    ["Zone climatique", params.climate_zone],
    ["Durée de vie de référence (ans)", params.duree_vie_ref],
    ["Surface de référence S_ref (m²)", params.s_ref],
    ["Ic_chantier forfaitaire (kg éq. CO2/m²)", params.ic_chantier],
    ["Inclure_Forfaits_Lots_Techniques", params.inclure_forfaits ? "OUI" : "NON"],
    ["Palier_RE2020_Cible", params.palier_cible],
    [],
    ["Paliers RE2020", "Seuil (kg éq. CO2/m²)"],
    ...thresholds.map((t) => [t.palier, t.seuil_kg_co2_m2]),
    [],
    ["Lot technique (Forfait)", "kg éq. CO2/m²"],
    ...forfaits.map((f) => [f.lot_name, f.forfait_kg_co2_m2]),
  ];
  const ws0 = XLSX.utils.aoa_to_sheet(paramsRows);
  ws0["!cols"] = [{ wch: 44 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, ws0, "00_Parametres_RE2020");

  // 01_Export_Revit
  const exportAoA = [
    [
      "Element_ID",
      "Categorie_Revit",
      "Niveau",
      "Nom_Type",
      "Materiau",
      "Pset_ACV_Lot_RE2020",
      "Pset_ACV_ID_INIES",
      "Surface_m2",
      "Volume_m3",
      "Nombre",
    ],
    ...summary.rows.map((r) => [
      r.element_id,
      r.categorie_revit,
      r.niveau,
      r.nom_type,
      r.materiau,
      r.lot_re2020,
      r.id_inies || "",
      r.surface_m2,
      r.volume_m3,
      r.nombre,
    ]),
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(exportAoA);
  ws1["!cols"] = [
    { wch: 12 }, { wch: 16 }, { wch: 10 }, { wch: 28 }, { wch: 20 },
    { wch: 36 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "01_Export_Revit");

  // 02_Base_FDES
  const fdesAoA = [
    [
      "ID_INIES",
      "Nom_Produit_FDES",
      "Type_Donnee",
      "Lot_RE2020",
      "Unite_Fonctionnelle",
      "DVE_ans",
      "Impact_CO2_UF_Base",
      "Impact_CO2_UF_Variante",
      "Description_Variante",
      "Lien_Fiche_INIES",
    ],
    ...fdesList.map((f) => [
      f.id_inies,
      f.nom_produit,
      f.type_donnee,
      f.lot_re2020,
      f.unite_fonctionnelle,
      f.dve_ans,
      f.impact_base,
      f.impact_variante,
      f.description_variante || "",
      f.lien_inies || "",
    ]),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(fdesAoA);
  ws2["!cols"] = [
    { wch: 18 }, { wch: 30 }, { wch: 18 }, { wch: 38 }, { wch: 16 },
    { wch: 10 }, { wch: 18 }, { wch: 20 }, { wch: 28 }, { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, "02_Base_FDES");

  // 03_Calcul_ACV (avec valeurs calculées à jour)
  const calcAoA = [
    [
      "Element_ID",
      "Categorie",
      "Niveau",
      "Nom_Type",
      "ID_INIES",
      "Nom_FDES",
      "Type_Donnee",
      "Lot_RE2020",
      "UF",
      "Quantite_Retenue",
      "DVE_ans",
      "Nb_Renouvellements_50ans",
      "Impact_Unit_Base",
      "Impact_Total_Base_kgCO2",
      "Ratio_Base_kgCO2_m2",
      "Impact_Unit_Variante",
      "Impact_Total_Variante_kgCO2",
      "Gain_Carbone_kgCO2",
      "Statut_QA",
    ],
    ...summary.rows.map((r) => [
      r.element_id,
      r.categorie_revit,
      r.niveau,
      r.nom_type,
      r.id_inies || "",
      r.fdes?.nom_produit || "",
      r.fdes?.type_donnee || "",
      r.fdes?.lot_re2020 || r.lot_re2020,
      r.uf,
      r.quantite_retenue,
      r.dve_ans ?? "",
      r.nb_renouvellements || "",
      r.impact_unit_base,
      Number(r.impact_total_base.toFixed(2)),
      Number(r.ratio_base_m2.toFixed(4)),
      r.impact_unit_variante,
      Number(r.impact_total_variante.toFixed(2)),
      Number(r.gain_carbone.toFixed(2)),
      r.statut_qa,
    ]),
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(calcAoA);
  XLSX.utils.book_append_sheet(wb, ws3, "03_Calcul_ACV");

  // 04_Import_Revit (table propre prête pour Dynamo Data.ImportExcel)
  const importAoA = [
    [
      "Element_ID",
      "Pset_ACV_Lot_RE2020",
      "Pset_ACV_ID_INIES",
      "Pset_ACV_Nom_FDES",
      "Pset_ACV_Type_Donnee",
      "Pset_ACV_DVE_ans",
      "Pset_ACV_Impact_CO2_kg",
      "Pset_ACV_Statut_Sync",
    ],
    ...summary.rows.map((r) => [
      r.element_id,
      r.fdes?.lot_re2020 || r.lot_re2020,
      r.id_inies || "ID A SAISIR",
      r.fdes?.nom_produit || "",
      r.fdes?.type_donnee || "",
      r.dve_ans ?? "",
      r.statut_qa === "OK" ? Number(r.impact_total_base.toFixed(2)) : "",
      r.statut_sync,
    ]),
  ];
  const ws4 = XLSX.utils.aoa_to_sheet(importAoA);
  ws4["!cols"] = [
    { wch: 14 }, { wch: 36 }, { wch: 20 }, { wch: 30 },
    { wch: 20 }, { wch: 14 }, { wch: 22 }, { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws4, "04_Import_Revit");

  // 05_Synthese_RE2020
  const synthAoA = [
    ["Indicateur RE2020", "Valeur", "Unité"],
    ["Ic_composants (Base)", Number(summary.icComposantsBase.toFixed(2)), "kg éq. CO2/m²"],
    ["Ic_chantier", summary.icChantier, "kg éq. CO2/m²"],
    ["Ic_construction (Base)", Number(summary.icConstructionBase.toFixed(2)), "kg éq. CO2/m²"],
    ["Ic_construction (Variante Opt.)", Number(summary.icConstructionVariante.toFixed(2)), "kg éq. CO2/m²"],
    ["Seuil cible RE2020", summary.seuilCible, "kg éq. CO2/m²"],
    ["Conformité RE2020", summary.conforme ? "CONFORME" : "NON CONFORME", ""],
    ["Empreinte Carbone Totale", Number(summary.empreinteTotaleTonnes.toFixed(2)), "t éq. CO2 / 50 ans"],
    [],
    ["Lot RE2020", "Base (kg/m²)", "Part (%)", "Variante (kg/m²)", "Gain (kg/m²)"],
    ...summary.lotBreakdown.map((l) => [
      l.lot,
      Number(l.impactBaseM2.toFixed(2)),
      Number(l.partPct.toFixed(1)),
      Number(l.impactVarianteM2.toFixed(2)),
      Number(l.gainM2.toFixed(2)),
    ]),
  ];
  const ws5 = XLSX.utils.aoa_to_sheet(synthAoA);
  ws5["!cols"] = [{ wch: 46 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, ws5, "05_Synthese_RE2020");

  XLSX.writeFile(wb, "UYARCI_Omer_BIM_6D_Rendu_2_Etude_ACV_Sync.xlsx");
}
