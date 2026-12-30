import Link from "next/link";

export default function NotFound() {
  return (
    <main className="p-6 max-w-xl mx-auto text-center space-y-4">
      <h1 className="text-3xl font-extrabold text-[#7300E6]">Página não encontrada</h1>
      <p className="text-gray-700">O endereço que você abriu não existe no Site Radar.</p>
      <div className="flex gap-3 justify-center">
        <Link href="/" className="bg-[#7300E6] text-white px-5 py-3 rounded-xl font-semibold shadow">Início</Link>
        <Link href="/buscar" className="bg-white border px-5 py-3 rounded-xl font-semibold shadow">Buscar por sigla</Link>
      </div>
    </main>
  );
}
