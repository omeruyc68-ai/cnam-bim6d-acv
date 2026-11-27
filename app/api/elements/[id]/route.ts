import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const elementId = Number(id);
    if (!Number.isInteger(elementId) || elementId <= 0) {
      return NextResponse.json({ error: "Element_ID invalide" }, { status: 400 });
    }

    const body = await req.json();
    const idInies =
      typeof body.id_inies === "string" && body.id_inies.trim() !== ""
        ? body.id_inies.trim()
        : null;

    const updatePayload: { id_inies: string | null; lot_re2020?: string } = {
      id_inies: idInies,
    };
    if (typeof body.lot_re2020 === "string" && body.lot_re2020.trim()) {
      updatePayload.lot_re2020 = body.lot_re2020.trim();
    }

    const { data, error } = await supabase
      .from("revit_elements")
      .update(updatePayload)
      .eq("element_id", elementId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("sync_logs").insert({
      source: "web_correction",
      filename: `Element #${elementId}`,
      total_elements: 1,
      anomalies_count: idInies ? 0 : 1,
      details: `Mise à jour ID INIES → ${idInies || "Vide"}`,
    });

    return NextResponse.json({ success: true, element: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
