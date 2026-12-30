// ===============================
// Formata a data para DD/MM/AA
// ===============================
export function formatarData(data: string) {
    const d = new Date(data);

    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
    const ano = String(d.getUTCFullYear()).slice(2); // 2 últimos dígitos

    return `${dia}/${mes}/${ano}`;
}

// ===============================
// Status SIMPLES (legado)
// ===============================
export function getStatus(dataVencimento: string) {
    if (!dataVencimento) {
        return {
            label: "Vencimento não informado",
            color: "gray",
        };
    }

    const hoje = new Date();
    const vencimento = new Date(dataVencimento);

    const diffMs = vencimento.getTime() - hoje.getTime();
    const diffDias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDias < 0) {
        return {
            label: "Acesso vencido",
            color: "red",
        };
    }

    if (diffDias <= 30) {
        return {
            label: "Acesso vence em breve",
            color: "yellow",
        };
    }

    return {
        label: "Acesso válido",
        color: "green",
    };
}

// ===============================
// Status PREMIUM (com textos e dias restantes)
// ===============================
export function getStatusPremium(dataVencimento: string) {
    if (!dataVencimento) {
        return {
            label: "Vencimento não informado",
            color: "gray",
            dias: 0,
            mensagem: "Vencimento não informado na base — confirme antes de ir a campo.",
        };
    }

    const hoje = new Date();
    const venc = new Date(dataVencimento);

    const diffMs = venc.getTime() - hoje.getTime();
    const diffDias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    // Já está vencido
    if (diffDias < 0) {
        return {
            label: "Acesso vencido",
            color: "red",
            dias: diffDias,
            mensagem: `❌ Acesso vencido há ${Math.abs(diffDias)} dias — peça renovação antes de ir a campo.`,
        };
    }

    // Faltam 30 dias ou menos
    if (diffDias <= 30) {
        return {
            label: "Acesso vence em breve",
            color: "yellow",
            dias: diffDias,
            mensagem: `⚠ Acesso vence em ${diffDias} dias`,
        };
    }

    // Normal
    return {
        label: "Acesso válido",
        color: "green",
        dias: diffDias,
        mensagem: `✔ Acesso dentro da validade`,
    };
}