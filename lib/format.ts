export function formatarDetentora(valor?: string | null): string {
  if (!valor || !valor.trim()) return "Detentora a confirmar";
  const v = valor.trim();
  if (/^pesquisando$/i.test(v) || /^n\/?a$/i.test(v)) return "Detentora a confirmar";
  return v.split(",").map((p) => p.trim()).filter(Boolean).join(", ");
}

export function textoOuPendente(valor?: string | null, pendente = "Não informado"): string {
  if (!valor || !String(valor).trim() || /^n\/?a$/i.test(String(valor).trim())) return pendente;
  return String(valor).trim();
}

export function isCapacitada(site: any): boolean {
  const v = String(site?.capacitado ?? "").trim().toLowerCase();
  return v === "sim" || v === "s" || v === "1" || v === "true";
}
