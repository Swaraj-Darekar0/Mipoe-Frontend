import React from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface QueueInspectorLayoutProps {
  queueTitle: string;
  queueCount: number;
  hasSelection: boolean;
  onClearSelection: () => void;
  queueContent: React.ReactNode;
  inspectorContent: React.ReactNode;
}

export const QueueInspectorLayout: React.FC<QueueInspectorLayoutProps> = ({
  queueTitle,
  queueCount,
  hasSelection,
  onClearSelection,
  queueContent,
  inspectorContent,
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 lg:gap-6 items-start">
      {/* Secondary Queue Rail (Level 2) */}
      <aside
        className={cn(
          "w-full md:w-64 lg:w-80 shrink-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs md:h-[calc(100vh-8.5rem)] md:overflow-y-auto",
          hasSelection ? "hidden md:block" : "block"
        )}
      >
        <div className="flex items-center justify-between mb-3 px-1.5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            {queueTitle}
          </h2>
          <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
            {queueCount}
          </span>
        </div>
        {queueContent}
      </aside>

      {/* Detail Inspector */}
      <section
        className={cn(
          "w-full flex-1 min-w-0",
          !hasSelection ? "hidden md:block" : "block"
        )}
      >
        {hasSelection && (
          <div className="md:hidden mb-3">
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white border border-slate-200 rounded-lg px-3 py-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to {queueTitle}
            </button>
          </div>
        )}
        {inspectorContent}
      </section>
    </div>
  );
};
