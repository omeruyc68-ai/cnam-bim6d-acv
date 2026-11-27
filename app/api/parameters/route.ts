import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const VALID_PALIERS = ["2022-2024", "2025-2027", "2028-2030", "2031+"];

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.palier_cible === "string") {
      if (!VALID_PALIERS.includes(body.palier_cible)) {
        return NextResponse.json({ error: "Palier RE2020 invalide" }, { status: 400 });
      }
      updates.palier_cible = body.palier_cible;
    }

    if (typeof body.inclure_forfaits === "boolean") {
      updates.inclure_forfaits = body.inclure_forfaits;
    }

    if (body.s_ref !== undefined) {
      const sRef = Number(body.s_ref);
      if (isNaN(sRef) || sRef <= 0) {
        return NextResponse.json({ error: "S_ref invalide" }, { status: 400 });
      }
      updates.s_ref = sRef;
    }

    if (body.ic_chantier !== undefined) {
      const ic = Number(body.ic_chantier);
      if (isNaN(ic) || ic < 0) {
        return NextResponse.json({ error: "Ic_chantier invalide" }, { status: 400 });
      }
      updates.ic_chantier = ic;
    }

    const { data, error } = await supabase
      .from("acv_parameters")
      .update(updates)
      .eq("id", 1)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, params: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
