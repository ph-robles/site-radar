"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatarData } from "@/lib/status";
import { formatarDetentora, isCapacitada, textoOuPendente } from "@/lib/format";

type Faixa = "vencidos" | "7" | "15" | "30" | "semdata";

const FAIXAS: { id: Faixa; label: string; cor: string }[] = [
  { id: "vencidos", label: "Vencidos", cor: "bg-red-100 text-red-700 border-red-300" },
  { id: "7", label: "Vencem em até 7 dias", cor: "bg-orange-100 text-orange-800 border-orange-300" },
  { id: "15", label: "Vencem em 8 a 15 dias", cor: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  { id: "30", label: "Vencem em 16 a 30 dias", cor: "bg-amber-50 text-amber-800 border-amber-200" },
  { id: "semdata", label: "Sem data informada", cor: "bg-gray-100 text-gray-700 border-gray-300" },
];

function diasParaVencer(data?: string | null): number | null {
  if (!data) return null;
  const venc = new Date(data);
  if (isNaN(venc.getTime())) return null;
  const hoje = new Date();
  const hojeUTC = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate());
  const vencUTC = Date.UTC(venc.getUTCFullYear(), venc.getUTCMonth(), venc.getUTCDate());
  return Math.round((vencUTC - hojeUTC) / 86400000);
}

function faixaDoSite(site: any): Faixa | null {
  const dias = diasParaVencer(site.data_vencimento);
  if (dias === null) return "semdata";
  if (dias < 0) return "vencidos";
  if (dias <= 7) return "7";
  if (dias <= 15) return "15";
  if (dias <= 30) return "30";
  return null;
}

export default function VencimentosPage() {
  const router = useRouter();
  const [autenticado, setAutenticado] = useState<boolean | null>(null);
  const [sites, setSites] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [faixa, setFaixa] = useState<Faixa>("vencidos");
  const [detentora, setDetentora] = useState("");
  const [soCapacitadas, setSoCapacitadas] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    document.title = "Fila de vencimentos — Site Radar";
    let ativo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return;
      if (data.session) {
        setAutenticado(true);
      } else {
        setAutenticado(false);
        router.replace("/login?next=/vencimentos");
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!ativo) return;
      setAutenticado(Boolean(session));
      if (!session) router.replace("/login?next=/vencimentos");
    });
    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    if (!autenticado) return;
    (async () => {
      try {
        const todos: any[] = [];
        const pagina = 1000;
        for (let inicio = 0; ; inicio += pagina) {
          const { data, error } = await supabase
            .from("sites")
            .select("id, sigla, nome, endereco, detentora, data_vencimento, capacitado, lat, lon")
            .order("data_vencimento", { ascending: true, nullsFirst: false })
            .range(inicio, inicio + pagina - 1);
          if (error) throw error;
          todos.push(...(data ?? []));
          if (!data || data.length < pagina) break;
        }
        setSites(todos);
      } catch {
        setErro("Não foi possível carregar a fila de vencimentos. Tente novamente.");
      } finally {
        setCarregando(false);
      }
    })();
  }, [autenticado]);

  const detentoras = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => set.add(formatarDetentora(s.detentora)));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [sites]);

  const filtradosBase = useMemo(
    () =>
      sites.filter(
        (s) =>
          (!detentora || formatarDetentora(s.detentora) === detentora) &&
          (!soCapacitadas || isCapacitada(s))
      ),
    [sites, detentora, soCapacitadas]
  );

  const contagens = useMemo(() => {
    const c: Record<Faixa, number> = { vencidos: 0, "7": 0, "15": 0, "30": 0, semdata: 0 };
    filtradosBase.forEach((s) => {
      const f = faixaDoSite(s);
      if (f) c[f]++;
    });
    return c;
  }, [filtradosBase]);

  const lista = useMemo(
    () =>
      filtradosBase
        .filter((s) => faixaDoSite(s) === faixa)
        .sort((a, b) => {
          const da = diasParaVencer(a.data_vencimento);
          const db = diasParaVencer(b.data_vencimento);
          if (da === null && db === null) return String(a.sigla).localeCompare(String(b.sigla));
          if (da === null) return 1;
          if (db === null) return -1;
          return da - db;
        }),
    [filtradosBase, faixa]
  );

  async function copiarLista() {
    const titulo = FAIXAS.find((f) => f.id === faixa)?.label ?? faixa;
    const linhas = [
      `Fila de vencimentos — ${titulo}${detentora ? ` — ${detentora}` : ""}${soCapacitadas ? " — só capacitadas" : ""}`,
      ...lista.map(
        (s) =>
          `${s.sigla ?? "sem sigla"} | ${formatarDetentora(s.detentora)} | vencimento: ${
            s.data_vencimento ? formatarData(s.data_vencimento) : "não informado"
          }`
      ),
    ];
    const texto = linhas.join("\n");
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

  if (!autenticado) {
    return (
      <main className="p-4 max-w-xl mx-auto">
        <div className="bg-white rounded-2xl shadow border p-6 text-center space-y-4 mt-10">
          <p className="text-5xl">🔒</p>
          <h1 className="text-2xl font-extrabold text-[#7300E6]">Área do adm</h1>
          <p className="text-gray-700">A fila de vencimentos é restrita ao administrador.</p>
          <Link
            href="/login?next=/vencimentos"
            className="block w-full min-h-[56px] bg-[#7300E6] text-white px-4 py-3 rounded-xl font-bold shadow"
          >
            Entrar como adm
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="p-4 max-w-xl mx-auto space-y-4">
      <div className="bg-[#7300E6] text-white p-6 rounded-2xl shadow-lg">
        <h1 className="text-3xl font-extrabold">⏰ Fila de vencimentos</h1>
        <p className="text-white/90 text-sm mt-1">
          Acessos por urgência, para pedir renovação antes de a equipe ir a campo.
        </p>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/login?next=/vencimentos");
          }}
          className="mt-3 bg-white/15 border border-white/40 text-white px-4 py-2 rounded-xl font-bold min-h-[44px]"
        >
          Sair
        </button>
      </div>

      {carregando && <p className="text-center font-semibold py-8 text-[#111827]">Carregando fila...</p>}
      {erro && <p className="text-red-600 font-semibold">{erro}</p>}

      {!carregando && !erro && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {FAIXAS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFaixa(f.id)}
                className={`min-h-[64px] rounded-2xl border-2 p-3 text-left shadow active:scale-95 transition ${f.cor} ${
                  faixa === f.id ? "ring-4 ring-[#7300E6]/40" : ""
                } ${f.id === "semdata" ? "col-span-2" : ""}`}
              >
                <span className="block text-2xl font-extrabold">{contagens[f.id]}</span>
                <span className="block text-xs font-bold">{f.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow border p-4 space-y-3">
            <label className="block text-sm font-bold text-gray-700">
              Detentora
              <select
                value={detentora}
                onChange={(e) => setDetentora(e.target.value)}
                className="mt-1 w-full min-h-[52px] rounded-xl border px-3 text-base bg-white text-[#111827]"
              >
                <option value="">Todas as detentoras</option>
                {detentoras.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-3 min-h-[52px] text-base font-semibold text-[#111827]">
              <input
                type="checkbox"
                checked={soCapacitadas}
                onChange={(e) => setSoCapacitadas(e.target.checked)}
                className="w-6 h-6 accent-[#7300E6]"
              />
              Só ERBs capacitadas
            </label>
            <button
              onClick={copiarLista}
              disabled={lista.length === 0}
              className="w-full min-h-[56px] bg-[#7300E6] disabled:bg-gray-300 text-white px-4 py-3 rounded-xl font-bold shadow active:scale-95 transition"
            >
              {copiado ? "✅ Lista copiada" : `Copiar lista (${lista.length})`}
            </button>
          </div>

          <h2 className="text-xl font-extrabold text-[#7300E6]">
            {FAIXAS.find((f) => f.id === faixa)?.label} — {lista.length}
          </h2>

          {lista.length === 0 && (
            <p className="bg-white rounded-2xl border shadow p-5 text-gray-700">
              Nenhum site nesta faixa com os filtros atuais.
            </p>
          )}

          <div className="space-y-3">
            {lista.slice(0, 300).map((s) => {
              const dias = diasParaVencer(s.data_vencimento);
              return (
                <div key={s.id} className="bg-white rounded-2xl shadow border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/erb/${s.id}`} className="text-2xl font-extrabold text-[#7300E6] hover:underline">
                      {s.sigla ?? "—"}
                    </Link>
                    {isCapacitada(s) && (
                      <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full font-semibold">
                        ⚡ Capacitada
                      </span>
                    )}
                  </div>
                  <p className="text-gray-700 font-medium">{textoOuPendente(s.nome, "Nome não informado")}</p>
                  <p className="text-[#374151] text-sm">{textoOuPendente(s.endereco, "Endereço não informado")}</p>
                  <p className="text-sm mt-2 text-[#374151]">
                    <b>Detentora:</b> {formatarDetentora(s.detentora)}
                  </p>
                  <p className="text-sm text-[#374151]">
                    <b>Vencimento:</b>{" "}
                    {s.data_vencimento ? formatarData(s.data_vencimento) : "não informado"}
                    {dias !== null &&
                      (dias < 0
                        ? ` — vencido há ${Math.abs(dias)} dias`
                        : dias === 0
                          ? " — vence hoje"
                          : ` — vence em ${dias} dias`)}
                  </p>
                </div>
              );
            })}
          </div>
          {lista.length > 300 && (
            <p className="text-sm text-[#374151] text-center">
              Mostrando os 300 mais urgentes de {lista.length}. Use o filtro por detentora ou copie a lista completa.
            </p>
          )}
        </>
      )}
    </main>
  );
}
