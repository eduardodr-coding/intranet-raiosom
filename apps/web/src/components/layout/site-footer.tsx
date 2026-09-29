import Image from 'next/image';

/** Rodapé discreto com o selo de qualidade PADI. */
export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border">
      <div className="mx-auto flex w-full max-w-[1248px] items-center justify-between gap-4 px-4 py-6 lg:px-6">
        <p className="text-[12px] text-muted">Centro Clínico Raio Som · Uso interno</p>
        <Image
          src="/brand/selo-padi.png"
          alt="Qualidade PADI acreditada pelo CBR"
          width={52}
          height={52}
          className="rounded-full bg-[#fff] p-0.5"
        />
      </div>
    </footer>
  );
}
