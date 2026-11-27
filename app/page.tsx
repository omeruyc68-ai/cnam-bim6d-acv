import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { DashboardClient } from "@/components/DashboardClient";
import {
  AcvParameters,
  FdesItem,
  ForfaitLot,
  Re2020Threshold,
  RevitElement,
  SyncLog,
} from "@/lib/acv-engine";

async function DashboardLoader() {
  const [paramsRes, thresholdsRes, forfaitsRes, fdesRes, elementsRes, logsRes] =
    await Promise.all([
      supabase.from("acv_parameters").select("*").eq("id", 1).single(),
      supabase.from("re2020_thresholds").select("*").order("ordre"),
      supabase.from("forfaits_lots_techniques").select("*").order("ordre"),
      supabase.from("fdes_library").select("*").order("lot_re2020"),
      supabase.from("revit_elements").select("*").order("element_id"),
      supabase
        .from("sync_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  const params: AcvParameters = paramsRes.data ?? {
    id: 1,
    project_name: "Projet USCN6 - BIM 6D & 7D",
    author: "Omer UYARCI",
    revision: "Ind A",
    typology: "Logements collectifs",
    climate_zone: "H1b",
    duree_vie_ref: 50,
    s_ref: 1200,
    ic_chantier: 25,
    inclure_forfaits: true,
    palier_cible: "2022-2024",
  };

  const thresholds: Re2020Threshold[] = thresholdsRes.data ?? [];
  const forfaits: ForfaitLot[] = forfaitsRes.data ?? [];
  const fdesList: FdesItem[] = fdesRes.data ?? [];
  const elements: RevitElement[] = elementsRes.data ?? [];
  const syncLogs: SyncLog[] = logsRes.data ?? [];

  return (
    <DashboardClient
      params={params}
      thresholds={thresholds}
      forfaits={forfaits}
      fdesList={fdesList}
      elements={elements}
      syncLogs={syncLogs}
    />
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-600 text-sm font-medium">
          Chargement des données ACV depuis Supabase…
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
