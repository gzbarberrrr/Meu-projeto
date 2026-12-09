import { BottomNav } from "@/components/app/bottom-nav";
import { AskButton } from "@/components/ai/ask-button";

/** Os 5 separadores da app, com a navegação inferior. */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main id="conteudo" className="mx-auto flex max-w-3xl flex-col gap-6 px-5 pb-48 pt-6">
        {children}
      </main>
      <AskButton />
      <BottomNav />
    </>
  );
}
