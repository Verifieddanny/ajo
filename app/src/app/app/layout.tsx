import { Suspense } from "react";
import { WalletProvider } from "@/components/WalletProvider";
import { Toasts, TopBar } from "@/components/app/bits";

export const metadata = { title: "Circles" };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WalletProvider>
      <div className="min-h-screen bg-cream">
        <TopBar />
        <main className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 md:px-8 md:pt-12">
          <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[30px] bg-sand" />}>{children}</Suspense>
        </main>
        <Toasts />
      </div>
    </WalletProvider>
  );
}
