import { Suspense } from "react";
import { InteractiveDemo } from "@/components/InteractiveDemo";

export default function DemoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Loading interactive AI receptionist demo...
        </div>
      }
    >
      <InteractiveDemo />
    </Suspense>
  );
}
