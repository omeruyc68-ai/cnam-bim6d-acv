export interface AcvParameters {
  id: number;
  project_name: string;
  author: string;
  revision: string;
  typology: string;
  climate_zone: string;
  duree_vie_ref: number;
  s_ref: number;
  ic_chantier: number;
  inclure_forfaits: boolean;
  palier_cible: string;
}

export interface Re2020Threshold {
  palier: string;
  seuil_kg_co2_m2: number;
  ordre: number;
}

export interface ForfaitLot {
  lot_name: string;
  forfait_kg_co2_m2: number;
  ordre: number;
}

export interface FdesItem {
  id_inies: string;
  nom_produit: string;
  type_donnee: "FDES Individuelle" | "FDES Collective" | "PEP" | "DED";
  lot_re2020: string;
  unite_fonctionnelle: "m3" | "m2" | "u";
  dve_ans: number;
  impact_base: number;
  impact_variante: number;
  description_variante: string | null;
  lien_inies: string | null;
}

export interface RevitElement {
  element_id: number;
  categorie_revit: string;
  niveau: string;
  nom_type: string;
  materiau: string;
  lot_re2020: string;
  id_inies: string | null;
  surface_m2: number;
  volume_m3: number;
  nombre: number;
}

export interface SyncLog {
  id: number;
  source: string;
  filename: string | null;
  total_elements: number;
  anomalies_count: number;
  details: string | null;
  created_at: string;
}

export type QaStatus = "OK" | "ID INIES MANQUANT" | "FDES INTROUVABLE";

export interface CalculatedElement extends RevitElement {
  fdes: FdesItem | null;
  quantite_retenue: number;
  uf: string;
  dve_ans: number | null;
  nb_renouvellements: number;
  impact_unit_base: number;
  impact_total_base: number;
  ratio_base_m2: number;
  impact_unit_variante: number;
  impact_total_variante: number;
  gain_carbone: number;
  statut_qa: QaStatus;
  statut_sync: "PRET POUR IMPORT" | "A CORRIGER";
}

export const LOTS_RE2020_OFFICIELS = [
  "1. VRD et aménagements extérieurs de la parcelle",
  "2. Fondations et infrastructure",
  "3. Superstructure - Maçonnerie",
  "4. Couverture - Étanchéité - Charpente - Zinguerie",
  "5. Cloisonnement - Doublage - Plafonds suspendus - Menuiseries intérieures",
  "6. Façades et menuiseries extérieures",
  "7. Revêtements des sols, murs et plafonds - Chape - Peintures - Produits de décoration",
  "8. CVC (Chauffage - Ventilation - Refroidissement - ECS)",
  "9. Installations sanitaires",
  "10. Réseaux d'énergie (courant fort)",
  "11. Réseaux de communication (courant faible)",
  "12. Appareils élévateurs et autres équipements de transport intérieur",
  "13. Équipement de production locale d'électricité",
];

export const LOT_SHORT_LABELS: Record<string, string> = {
  "1. VRD et aménagements extérieurs de la parcelle": "Lot 1 · VRD",
  "2. Fondations et infrastructure": "Lot 2 · Fondations",
  "3. Superstructure - Maçonnerie": "Lot 3 · Superstructure",
  "4. Couverture - Étanchéité - Charpente - Zinguerie": "Lot 4 · Couverture",
  "5. Cloisonnement - Doublage - Plafonds suspendus - Menuiseries intérieures": "Lot 5 · Cloisons & Doublages",
  "6. Façades et menuiseries extérieures": "Lot 6 · Façades & Baies",
  "7. Revêtements des sols, murs et plafonds - Chape - Peintures - Produits de décoration": "Lot 7 · Revêtements",
  "8. CVC (Chauffage - Ventilation - Refroidissement - ECS)": "Lot 8 · CVC (Forfait)",
  "9. Installations sanitaires": "Lot 9 · Plomberie (Forfait)",
  "10. Réseaux d'énergie (courant fort)": "Lot 10 · CFO (Forfait)",
  "11. Réseaux de communication (courant faible)": "Lot 11 · CFA (Forfait)",
  "12. Appareils élévateurs et autres équipements de transport intérieur": "Lot 12 · Ascenseurs (Forfait)",
  "13. Équipement de production locale d'électricité": "Lot 13 · PV (Forfait)",
};

export interface LotBreakdown {
  lot: string;
  shortLabel: string;
  impactBaseM2: number;
  impactVarianteM2: number;
  gainM2: number;
  partPct: number;
  isForfait: boolean;
  elementCount: number;
}

export interface AcvSummary {
  rows: CalculatedElement[];
  icComposantsBase: number;
  icComposantsVariante: number;
  icChantier: number;
  icForfaits: number;
  icConstructionBase: number;
  icConstructionVariante: number;
  gainCarboneM2: number;
  gainCarbonePct: number;
  empreinteTotaleTonnes: number;
  seuilCible: number;
  conforme: boolean;
  margeRe2020: number;
  lotBreakdown: LotBreakdown[];
  qualityBreakdown: {
    type: string;
    count: number;
    impactKg: number;
    pct: number;
  }[];
  interop: {
    total: number;
    ready: number;
    missingId: number;
    missingFdes: number;
    completenessPct: number;
  };
}

export function computeAcv(
  elements: RevitElement[],
  fdesList: FdesItem[],
  params: AcvParameters,
  thresholds: Re2020Threshold[],
  forfaits: ForfaitLot[],
  palierOverride?: string,
  inclureForfaitsOverride?: boolean
): AcvSummary {
  const fdesMap = new Map<string, FdesItem>();
  for (const f of fdesList) {
    fdesMap.set(f.id_inies, f);
  }

  const forfaitMap = new Map<string, number>();
  for (const fl of forfaits) {
    forfaitMap.set(fl.lot_name, Number(fl.forfait_kg_co2_m2));
  }

  const inclureForfaits =
    inclureForfaitsOverride !== undefined ? inclureForfaitsOverride : params.inclure_forfaits;
  const palierCible = palierOverride || params.palier_cible;
  const sRef = Number(params.s_ref) || 1200;
  const dvr = Number(params.duree_vie_ref) || 50;
  const icChantier = Number(params.ic_chantier) || 25;

  let totalBaseKg = 0;
  let totalVarKg = 0;
  let readyCount = 0;
  let missingIdCount = 0;
  let missingFdesCount = 0;

  const rows: CalculatedElement[] = elements.map((el) => {
    const idInies = el.id_inies?.trim() || "";
    const fdes = idInies ? fdesMap.get(idInies) ?? null : null;

    let statutQa: QaStatus = "OK";
    if (!idInies) {
      statutQa = "ID INIES MANQUANT";
      missingIdCount++;
    } else if (!fdes) {
      statutQa = "FDES INTROUVABLE";
      missingFdesCount++;
    } else {
      readyCount++;
    }

    const uf = fdes?.unite_fonctionnelle ?? "-";
    const quantite =
      uf === "m3"
        ? Number(el.volume_m3)
        : uf === "m2"
        ? Number(el.surface_m2)
        : uf === "u"
        ? Number(el.nombre)
        : 0;

    const dve = fdes?.dve_ans ?? null;
    const nbRenouv = dve && dve > 0 ? Math.ceil(dvr / dve) : 0;
    const impUnitBase = fdes ? Number(fdes.impact_base) : 0;
    const impUnitVar = fdes ? Number(fdes.impact_variante) : 0;
    const impTotalBase = fdes ? quantite * impUnitBase * nbRenouv : 0;
    const impTotalVar = fdes ? quantite * impUnitVar * nbRenouv : 0;

    totalBaseKg += impTotalBase;
    totalVarKg += impTotalVar;

    return {
      ...el,
      fdes,
      quantite_retenue: quantite,
      uf,
      dve_ans: dve,
      nb_renouvellements: nbRenouv,
      impact_unit_base: impUnitBase,
      impact_total_base: impTotalBase,
      ratio_base_m2: impTotalBase / sRef,
      impact_unit_variante: impUnitVar,
      impact_total_variante: impTotalVar,
      gain_carbone: impTotalBase - impTotalVar,
      statut_qa: statutQa,
      statut_sync: statutQa === "OK" ? "PRET POUR IMPORT" : "A CORRIGER",
    };
  });

  const icForfaits = inclureForfaits
    ? forfaits.reduce((acc, f) => acc + Number(f.forfait_kg_co2_m2), 0)
    : 0;

  const icComposantsModelisesBase = totalBaseKg / sRef;
  const icComposantsModelisesVar = totalVarKg / sRef;

  const icComposantsBase = icComposantsModelisesBase + icForfaits;
  const icComposantsVariante = icComposantsModelisesVar + icForfaits;

  const icConstructionBase = icComposantsBase + icChantier;
  const icConstructionVariante = icComposantsVariante + icChantier;

  const gainCarboneM2 = icConstructionBase - icConstructionVariante;
  const gainCarbonePct =
    icConstructionBase > 0 ? (gainCarboneM2 / icConstructionBase) * 100 : 0;

  const thresholdObj = thresholds.find((t) => t.palier === palierCible);
  const seuilCible = thresholdObj ? Number(thresholdObj.seuil_kg_co2_m2) : 740;
  const conforme = icConstructionBase <= seuilCible;
  const margeRe2020 = seuilCible - icConstructionBase;

  const lotBreakdown: LotBreakdown[] = LOTS_RE2020_OFFICIELS.map((lot) => {
    const lotRows = rows.filter((r) => (r.fdes?.lot_re2020 || r.lot_re2020) === lot);
    const forfaitVal = inclureForfaits ? forfaitMap.get(lot) ?? 0 : 0;
    const isForfait = forfaitMap.has(lot) && lotRows.length === 0;
    const baseM2 =
      lotRows.reduce((s, r) => s + r.impact_total_base, 0) / sRef + forfaitVal;
    const varM2 =
      lotRows.reduce((s, r) => s + r.impact_total_variante, 0) / sRef + forfaitVal;
    return {
      lot,
      shortLabel: LOT_SHORT_LABELS[lot] || lot,
      impactBaseM2: baseM2,
      impactVarianteM2: varM2,
      gainM2: baseM2 - varM2,
      partPct: icComposantsBase > 0 ? (baseM2 / icComposantsBase) * 100 : 0,
      isForfait,
      elementCount: lotRows.length,
    };
  });

  const types = ["FDES Individuelle", "FDES Collective", "PEP", "DED"];
  const qualityBreakdown = types.map((t) => {
    const tRows = rows.filter((r) => r.fdes?.type_donnee === t);
    const imp = tRows.reduce((s, r) => s + r.impact_total_base, 0);
    return {
      type: t,
      count: tRows.length,
      impactKg: imp,
      pct: totalBaseKg !== 0 ? (imp / totalBaseKg) * 100 : 0,
    };
  });

  const total = elements.length;
  const completenessPct = total > 0 ? (readyCount / total) * 100 : 0;

  return {
    rows,
    icComposantsBase,
    icComposantsVariante,
    icChantier,
    icForfaits,
    icConstructionBase,
    icConstructionVariante,
    gainCarboneM2,
    gainCarbonePct,
    empreinteTotaleTonnes: (icConstructionBase * sRef) / 1000,
    seuilCible,
    conforme,
    margeRe2020,
    lotBreakdown,
    qualityBreakdown,
    interop: {
      total,
      ready: readyCount,
      missingId: missingIdCount,
      missingFdes: missingFdesCount,
      completenessPct,
    },
  };
}
