"use client";

import { supabase } from "@/lib/supabase";
import { getStatusPremium, formatarData } from "@/lib/status";
import { formatarDetentora, textoOuPendente, isCapacitada } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import DistanciaCliente from "@/components/DistanciaCliente";
import BotoesPremium from "@/components/BotoesPremium";
import dynamic from "next/dynamic";
const MiniMapa = dynamic(() => import("@/components/MiniMapa"), { ssr: false });
import FotoGaleria from "@/components/FotoGaleria";
import PedirAcesso from "@/components/PedirAcesso";

const CAMPOS_EXTRA: [string, string][] = [
  ["cidade", "Cidade"], ["uf", "UF"], ["bairro", "Bairro"],
  ["operadora", "Operadora"], ["id_tim", "ID TIM"], ["id_anatel", "ID Anatel"],
  ["tipo_site", "Tipo de site"], ["tipo", "Tipo"],
  ["atualizado_em", "Base atualizada em"], ["updated_at", "Base atualizada em"],
];

export default function ErbDetalhesPage({ params }: any) {
  const router = useRouter();
  const id = Number(params.id);
  const [site, setSite] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!id) { setLoading(false); return; }
      const { data, error } = await supabase.from("sites").select("*").eq("id", id).single();
      if (!data || error) setSite(null); else setSite(data);
      setLoading(false);
    }
    fetchData();
  }, [id]);

  useEffect(() => { if (site?.sigla) document.title = `${site.sigla} — Site Radar`; }, [site]);

  if (loading) return <main className="p-4 text-center font-semibold">Carregando...</main>;

  if (!id || !site) {
    return (
      <main className="p-6 max-w-xl mx-auto text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#7300E6]">ERB não encontrada</h1>
        <p className="text-gray-700">O site solicitado não existe na base de dados.</p>
        <div className="flex gap-3 justify-center">
          <Link href="/" className="bg-[#7300E6] text-white px-5 py-3 rounded-xl font-semibold shadow">Início</Link>
          <Link href="/buscar" className="bg-white border text-[#111827] px-5 py-3 rounded-xl font-semibold shadow">Buscar por sigla</Link>
        </div>
      </main>
    );
  }

  const status = getStatusPremium(site.data_vencimento);
  const cor = status.color === "red" ? "bg-red-100 text-red-700"
    : status.color === "yellow" ? "bg-yellow-100 text-yellow-800"
    : status.color === "green" ? "bg-green-100 text-green-700"
    : "bg-gray-100 text-gray-700";
  const extras = CAMPOS_EXTRA.filter(([k]) => site[k] !== undefined && site[k] !== null && String(site[k]).trim() !== "");

  return (
    <main className="p-4 space-y-6 max-w-xl mx-auto">
      <button onClick={() => router.back()} className="bg-gray-200 text-[#111827] font-semibold px-4 py-2 rounded-xl shadow hover:bg-gray-300 transition">⬅️ Voltar</button>

      <div className="bg-[#7300E6] text-white p-6 rounded-2xl shadow-lg">
        <h1 className="text-3xl font-extrabold">{site.sigla}</h1>
        <p className="text-white/90">{textoOuPendente(site.nome, "Nome não informado")}</p>
        <p className="text-white/80 text-sm">{textoOuPendente(site.endereco, "Endereço não informado")}</p>
      </div>

      <MiniMapa lat={site.lat} lon={site.lon} />
      <DistanciaCliente lat={site.lat} lon={site.lon} />

      <div className="bg-white shadow-md rounded-2xl p-5 border space-y-3">
        <div className="flex flex-wrap gap-2">
          {isCapacitada(site) ? (
            <span className="px-4 py-1 rounded-full font-semibold bg-purple-100 text-purple-800">⚡ ERB capacitada</span>
          ) : (
            <span className="px-4 py-1 rounded-full font-semibold bg-gray-100 text-gray-700">ERB não capacitada</span>
          )}
          <span className={`px-4 py-1 rounded-full font-semibold ${cor}`}>{status.label}</span>
        </div>
        <p className="text-sm text-[#374151]">Capacitada indica a estrutura do site. Quem libera a entrada é o acesso: confira o vencimento abaixo antes de ir a campo.</p>
        <p className="text-sm text-[#374151]"><b>Vencimento do acesso:</b> {site.data_vencimento ? formatarData(site.data_vencimento) : "não informado"}</p>
        <p className="text-sm font-semibold text-[#111827]">{status.mensagem}</p>
      </div>

      <div className="bg-white shadow-md rounded-2xl p-5 space-y-3 border text-black">
        <h2 className="text-xl font-bold text-[#7300E6]">🔧 Detalhes do site</h2>
        <div className="space-y-1 text-sm">
          <p><b>Sigla:</b> {site.sigla}</p>
          <p><b>Nome:</b> {textoOuPendente(site.nome)}</p>
          <p><b>Endereço:</b> {textoOuPendente(site.endereco)}</p>
          <p><b>Detentora (pedido de acesso):</b> {formatarDetentora(site.detentora)}</p>
          <p><b>Retirada da chave:</b> {textoOuPendente(site.retirada_chave)}</p>
          <p><b>Informação de acesso:</b> {textoOuPendente(site.informacao)}</p>
          <p><b>ID interno:</b> {site.id}</p>
          {extras.map(([k, label]) => (<p key={k}><b>{label}:</b> {String(site[k])}</p>))}
          <p><b>Latitude:</b> {site.lat ?? "não informada"}</p>
          <p><b>Longitude:</b> {site.lon ?? "não informada"}</p>
        </div>
      </div>

      <PedirAcesso site={site} />
      <FotoGaleria sigla={site.sigla} endereco={site.endereco} />
      <BotoesPremium lat={site.lat} lon={site.lon} />
    </main>
  );
}
