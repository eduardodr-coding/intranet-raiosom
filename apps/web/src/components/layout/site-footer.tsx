import Image from 'next/image';

/** Rodapé do mobile com o selo PADI. No desktop o selo fica no pé da barra lateral. */
export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-border lg:hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-5">
        <p className="text-[12px] leading-snug text-muted">
          Centro Clínico Raio Som · Uso interno
          <br />
          Desenvolvido por <span className="font-semibold text-text">Eduardo Dorneles</span>
        </p>
        <Image
          src="/brand/selo-padi.png"
          alt="Qualidade PADI acreditada pelo CBR"
          width={44}
          height={44}
          className="rounded-full bg-seal p-0.5"
        />
      </div>
    </footer>
  );
}
