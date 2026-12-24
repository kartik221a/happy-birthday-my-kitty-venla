import Experience from "@/world/Experience";
import Overlay from "@/ui/Overlay";

export default function Home() {
  return (
    <main className="fixed inset-0 overflow-hidden bg-ink select-none">
      <Experience />
      <Overlay />
    </main>
  );
}
