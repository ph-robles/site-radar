"use client";

import { useState, useEffect } from "react";
import Loader from "@/components/Loader";
import SiteCardPremium from "@/components/SiteCardPremium";
import { buscarSitesProximos } from "@/services/sites";
import Link from "next/link";

export default function ProximoPage() {
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState("");
    const [sites, setSites] = useState<any[]>([]);

    function tentar() {
        setLoading(true); setErro("");
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = pos.coords.latitude;
                const lon = pos.coords.longitude;

                const resultado = await buscarSitesProximos(lat, lon);
                setSites(resultado);
                setLoading(false);
            },
            () => {
                setErro("Permita o acesso à localização para continuar.");
                setLoading(false);
            }
        );
    }
    useEffect(() => { tentar(); }, []);

    return (
        <main className="p-4 max-w-xl mx-auto space-y-4">
            <h1 className="text-2xl font-bold text-gray-800">
                📍 ERBs próximas de você
            </h1>

            {loading && <Loader />}
            {erro && (
                <div className="bg-white border rounded-2xl p-5 space-y-3">
                    <p className="text-red-600 font-semibold">Não foi possível obter sua localização.</p>
                    <p className="text-sm text-gray-600">Ative o GPS e permita a localização, ou busque pela sigla do site.</p>
                    <div className="flex gap-3">
                        <button onClick={tentar} className="bg-[#7300E6] text-white px-4 py-2 rounded-xl font-semibold">Tentar novamente</button>
                        <Link href="/buscar" className="bg-white border px-4 py-2 rounded-xl font-semibold">Buscar por sigla</Link>
                    </div>
                </div>
            )}

            <div className="space-y-4">
                {sites.map((s, i) => (
                    <SiteCardPremium key={i} site={s} />
                ))}
            </div>
        </main>
    );
}