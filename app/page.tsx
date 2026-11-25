import Image from "next/image";
import Logo from "@/public/image/logo-kasa-full.svg"


export default function Home() {
  return (
    // flex-1: fills the height left between the header and the footer (content centered in it)
    <main className="flex flex-1 items-center justify-center">
      <div className="flex flex-col items-center rounded-[10px] border border-black p-8">
        <Image
        src={Logo}
        alt="Logo principal Kasa"
        loading="eager"
        />
        <p>Site en cours de construction</p>
      </div>
    </main>
  );
}