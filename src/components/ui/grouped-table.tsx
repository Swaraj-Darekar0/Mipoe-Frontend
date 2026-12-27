import React, { useState, useRef } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GroupedTableColumn<T> {
  id: string;
  header: React.ReactNode;
  align?: "left" | "center" | "right";
  width?: number;
  minWidth?: number;
  className?: string;
  cell: (row: T, group: GroupedTableGroup<T>) => React.ReactNode;
}

export interface GroupedTableGroup<T> {
  id: string | number;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  rows: T[];
  defaultOpen?: boolean;
  emptyText?: string;
}

interface GroupedTableProps<T> {
  groups: GroupedTableGroup<T>[];
  columns: GroupedTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  rowClassName?: (row: T) => string;
  toolbar?: React.ReactNode;
  animated?: boolean;
  resizable?: boolean;
  emptyState?: React.ReactNode;
  className?: string;
}

export function GroupedTable<T>({
  groups,
  columns,
  getRowKey,
  rowClassName,
  toolbar,
  animated = true,
  resizable = true,
  emptyState,
  className,
}: GroupedTableProps<T>) {
  const [openGroups, setOpenGroups] = useState<Record<string | number, boolean>>(() => {
    const initial: Record<string | number, boolean> = {};
    groups.forEach((g) => {
      initial[g.id] = g.defaultOpen ?? true;
    });
    return initial;
  });

  const [colWidths, setColWidths] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    columns.forEach((col) => {
      if (col.width) initial[col.id] = col.width;
    });
    return initial;
  });

  const resizingColRef = useRef<{ id: string; startX: number; startWidth: number; minWidth: number } | null>(null);

  const toggleGroup = (id: string | number) => {
    setOpenGroups((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const handleColResizeStart = (e: React.MouseEvent, col: GroupedTableColumn<T>) => {
    if (!resizable) return;
    e.preventDefault();
    const th = (e.currentTarget as HTMLElement).parentElement;
    const currentWidth = colWidths[col.id] ?? th?.getBoundingClientRect().width ?? 160;
    resizingColRef.current = {
      id: col.id,
      startX: e.clientX,
      startWidth: currentWidth,
      minWidth: col.minWidth ?? 90,
    };

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!resizingColRef.current) return;
      const { id, startX, startWidth, minWidth } = resizingColRef.current;
      const next = Math.max(minWidth, startWidth + (moveEvent.clientX - startX));
      setColWidths((prev) => ({ ...prev, [id]: next }));
    };

    const onMouseUp = () => {
      resizingColRef.current = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {toolbar && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          {toolbar}
        </div>
      )}

      {groups.length === 0 ? (
        emptyState || (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            No grouped records to display.
          </div>
        )
      ) : (
        <div className="space-y-3">
          {groups.map((group) => {
            const isOpen = openGroups[group.id] ?? group.defaultOpen ?? true;

            return (
              <Collapsible.Root
                key={group.id}
                open={isOpen}
                onOpenChange={() => toggleGroup(group.id)}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                {/* Group Header */}
                <Collapsible.Trigger asChild>
                  <button
                    type="button"
                    className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50/70 hover:bg-slate-100/70 transition-colors text-left border-b border-slate-200/80"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ChevronRight
                        className={cn(
                          "w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200",
                          isOpen && "rotate-90"
                        )}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-sm sm:text-base truncate">
                          {group.title}
                        </div>
                        {group.subtitle && (
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {group.subtitle}
                          </div>
                        )}
                      </div>
                    </div>

                    {group.badges && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {group.badges}
                      </div>
                    )}
                  </button>
                </Collapsible.Trigger>

                {/* Collapsible Table Body */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <Collapsible.Content forceMount asChild>
                      <motion.div
                        initial={animated ? { height: 0, opacity: 0 } : false}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={animated ? { height: 0, opacity: 0 } : undefined}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        {group.rows.length === 0 ? (
                          <div className="px-4 py-6 text-xs text-slate-400 italic text-center">
                            {group.emptyText || "No items in this group."}
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                  {columns.map((col) => (
                                    <th
                                      key={col.id}
                                      style={colWidths[col.id] ? { width: colWidths[col.id], minWidth: colWidths[col.id] } : undefined}
                                      className={cn(
                                        "relative px-3.5 py-2.5 select-none whitespace-nowrap",
                                        col.align === "right" && "text-right",
                                        col.align === "center" && "text-center",
                                        col.className
                                      )}
                                    >
                                      {col.header}
                                      {resizable && (
                                        <span
                                          onMouseDown={(e) => handleColResizeStart(e, col)}
                                          className="hidden lg:block absolute top-1.5 bottom-1.5 right-0 w-1 cursor-col-resize hover:bg-indigo-400/70 rounded"
                                        />
                                      )}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-sm">
                                {group.rows.map((row) => (
                                  <tr
                                    key={getRowKey(row)}
                                    className={cn(
                                      "hover:bg-slate-50/80 transition-colors",
                                      rowClassName?.(row)
                                    )}
                                  >
                                    {columns.map((col) => (
                                      <td
                                        key={col.id}
                                        className={cn(
                                          "px-3.5 py-2.5 align-middle",
                                          col.align === "right" && "text-right",
                                          col.align === "center" && "text-center",
                                          col.className
                                        )}
                                      >
                                        {col.cell(row, group)}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </motion.div>
                    </Collapsible.Content>
                  )}
                </AnimatePresence>
              </Collapsible.Root>
            );
          })}
        </div>
      )}
    </div>
  );
}
