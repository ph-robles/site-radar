"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

function LoginForm() {
    const searchParams = useSearchParams();
    const nextParam = searchParams.get("next");
    const next = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/vencimentos";
    const [email, setEmail] = useState("");
    const [msg, setMsg] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function login() {
        setEnviando(true);
        setMsg("");
        const { error } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: {
                // Só entra quem já é usuário adm criado no Supabase.
                // Sem isto, qualquer e-mail criaria conta pelo link mágico.
                shouldCreateUser: false,
                emailRedirectTo: `${window.location.origin}${next}`,
            },
        });
        setEnviando(false);
        if (error) {
            setMsg("Não foi possível enviar o link. Confira o e-mail de adm cadastrado no Supabase.");
        } else {
            setMsg("✅ Link de login enviado para seu e-mail. Abra o link neste aparelho.");
        }
    }

    return (
        <main className="min-h-screen flex items-center justify-center p-4">
            <div className="bg-white p-6 rounded-2xl shadow w-full max-w-sm space-y-4">
                <h1 className="text-xl font-bold text-center">🔒 Acesso do adm</h1>
                <p className="text-sm text-gray-600 text-center">
                    A fila de vencimentos é só para o administrador. Informe o e-mail cadastrado e receba o link de entrada.
                </p>
                <input
                    type="email"
                    placeholder="Seu e-mail de adm"
                    className="w-full border p-3 rounded-xl min-h-[52px]"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                />
                <button
                    onClick={login}
                    disabled={enviando || !email.trim()}
                    className="w-full bg-[#7300E6] disabled:bg-gray-300 text-white py-3 rounded-xl font-bold min-h-[52px]"
                >
                    {enviando ? "Enviando..." : "Receber link de entrada"}
                </button>
                {msg && <p className="text-sm text-center">{msg}</p>}
            </div>
        </main>
    );
}

export default function LoginPage() {
    return (
        <Suspense>
            <LoginForm />
        </Suspense>
    );
}
