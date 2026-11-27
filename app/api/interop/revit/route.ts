import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { computeAcv, RevitElement } from "@/lib/acv-engine";

export async function GET() {
  const [paramsRes, thresholdsRes, forfaitsRes, fdesRes, elementsRes] =
    await Promise.all([
      supabase.from("acv_parameters").select("*").eq("id", 1).single(),
      supabase.from("re2020_thresholds").select("*").order("ordre"),
      supabase.from("forfaits_lots_techniques").select("*").order("ordre"),
      supabase.from("fdes_library").select("*").order("lot_re2020"),
      supabase.from("revit_elements").select("*").order("element_id"),
    ]);

  if (elementsRes.error || fdesRes.error || paramsRes.error) {
    return NextResponse.json(
      { error: "Erreur lecture Supabase" },
      { status: 500 }
    );
  }

  const summary = computeAcv(
    elementsRes.data ?? [],
    fdesRes.data ?? [],
    paramsRes.data,
    thresholdsRes.data ?? [],
    forfaitsRes.data ?? []
  );

  const importRevitRows = summary.rows.map((r) => ({
    Element_ID: r.element_id,
    Pset_ACV_Lot_RE2020: r.fdes?.lot_re2020 || r.lot_re2020,
    Pset_ACV_ID_INIES: r.id_inies || "ID A SAISIR",
    Pset_ACV_Nom_FDES: r.fdes?.nom_produit || "",
    Pset_ACV_Type_Donnee: r.fdes?.type_donnee || "",
    Pset_ACV_DVE_ans: r.dve_ans ?? null,
    Pset_ACV_Impact_CO2_kg:
      r.statut_qa === "OK" ? Number(r.impact_total_base.toFixed(2)) : null,
    Pset_ACV_Statut_Sync: r.statut_sync,
  }));

  return NextResponse.json({
    project: paramsRes.data.project_name,
    palier_cible: paramsRes.data.palier_cible,
    kpis: {
      ic_composants_base: Number(summary.icComposantsBase.toFixed(2)),
      ic_chantier: summary.icChantier,
      ic_construction_base: Number(summary.icConstructionBase.toFixed(2)),
      ic_construction_variante: Number(summary.icConstructionVariante.toFixed(2)),
      conforme_re2020: summary.conforme,
      seuil_cible: summary.seuilCible,
      completeness_pct: Number(summary.interop.completenessPct.toFixed(1)),
      anomalies: summary.interop.missingId + summary.interop.missingFdes,
    },
    import_revit: importRevitRows,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode: "upsert" | "replace" = body.mode === "replace" ? "replace" : "upsert";
    const source: string =
      body.source === "dynamo_api" ? "dynamo_api" : "excel_upload";
    const filename: string = typeof body.filename === "string" ? body.filename : "api_sync";
    const rawElements = Array.isArray(body.elements) ? body.elements : [];

    if (rawElements.length === 0) {
      return NextResponse.json(
        { error: "Aucun élément fourni dans le payload." },
        { status: 400 }
      );
    }

    const sanitized: RevitElement[] = [];
    for (const item of rawElements) {
      const eid = Number(item.element_id);
      if (!Number.isInteger(eid) || eid <= 0) continue;

      const surface = Math.max(0, Number(item.surface_m2) || 0);
      const volume = Math.max(0, Number(item.volume_m3) || 0);
      const nombre = Math.max(0, Math.round(Number(item.nombre) || 1));

      sanitized.push({
        element_id: eid,
        categorie_revit: String(item.categorie_revit || "Murs").trim(),
        niveau: String(item.niveau || "RDC").trim(),
        nom_type: String(item.nom_type || "Type inconnu").trim(),
        materiau: String(item.materiau || "Non défini").trim(),
        lot_re2020: String(item.lot_re2020 || "3. Superstructure - Maçonnerie").trim(),
        id_inies: item.id_inies ? String(item.id_inies).trim() : null,
        surface_m2: surface,
        volume_m3: volume,
        nombre,
      });
    }

    if (sanitized.length === 0) {
      return NextResponse.json(
        { error: "Aucun Element_ID valide (> 0) trouvé." },
        { status: 400 }
      );
    }

    if (mode === "replace") {
      const { error: delErr } = await supabase
        .from("revit_elements")
        .delete()
        .gt("element_id", 0);
      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 500 });
      }
    }

    const { error: upsErr } = await supabase
      .from("revit_elements")
      .upsert(sanitized, { onConflict: "element_id" });

    if (upsErr) {
      return NextResponse.json({ error: upsErr.message }, { status: 500 });
    }

    const anomaliesCount = sanitized.filter((e) => !e.id_inies).length;
    await supabase.from("sync_logs").insert({
      source,
      filename,
      total_elements: sanitized.length,
      anomalies_count: anomaliesCount,
      details: `Mode ${mode} — ${sanitized.length} éléments synchronisés`,
    });

    const { data: updatedElements } = await supabase
      .from("revit_elements")
      .select("*")
      .order("element_id");

    return NextResponse.json({
      success: true,
      synced_count: sanitized.length,
      anomalies_count: anomaliesCount,
      elements: updatedElements ?? sanitized,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
