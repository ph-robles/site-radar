"use client";

import { useState } from "react";
import { formatarData, getStatusPremium } from "@/lib/status";
import { formatarDetentora, textoOuPendente } from "@/lib/format";

export function textoPedidoAcesso(site: any) {
  const status = getStatusPremium(site.data_vencimento);
  const origem = typeof window !== "undefined" ? window.location.origin : "https://site-radar.vercel.app";
  const linhas = [
    "Pedido de acesso — Site Radar",
    `Sigla: ${site.sigla ?? "não informada"}`,
    `Nome: ${textoOuPendente(site.nome)}`,
    `Detentora: ${formatarDetentora(site.detentora)}`,
    `Vencimento do acesso: ${site.data_vencimento ? formatarData(site.data_vencimento) : "não informado"} (${status.label})`,
  ];
  if (site.lat != null && site.lon != null) linhas.push(`Coordenadas: ${site.lat}, ${site.lon}`);
  if (site.id != null) linhas.push(`Detalhe: ${origem}/erb/${site.id}`);
  return linhas.join("\n");
}

export default function PedirAcesso({ site }: { site: any }) {
  const [copiado, setCopiado] = useState(false);
  const texto = textoPedidoAcesso(site);
  const status = getStatusPremium(site.data_vencimento);
  const urgente = status.color !== "green";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  async function enviar() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: `Pedido de acesso ${site.sigla ?? ""}`, text: texto });
        return;
      } catch {
        /* usuário cancelou ou share indisponível: cai para WhatsApp */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className={`mt-4 rounded-xl border p-3 ${urgente ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-200"}`}>
      <p className="text-sm font-bold text-gray-800">📩 Pedir acesso</p>
      <p className="text-xs text-[#374151] mt-1">
        Copie o pedido pronto ou envie para o contato responsável. Nenhum dado é gravado no site.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        <button
          onClick={copiar}
          className="min-h-[52px] bg-[#7300E6] text-white px-4 py-3 rounded-xl font-bold shadow active:scale-95 transition"
        >
          {copiado ? "✅ Pedido copiado" : "Copiar pedido de acesso"}
        </button>
        <button
          onClick={enviar}
          className="min-h-[52px] bg-green-600 text-white px-4 py-3 rounded-xl font-bold shadow active:scale-95 transition"
        >
          Enviar pedido
        </button>
      </div>
    </div>
  );
}
