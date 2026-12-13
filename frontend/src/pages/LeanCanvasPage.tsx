import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, Pencil, Plus, Printer, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type {
  LeanCanvasItemDto,
  LeanCanvasSection,
  WorkspaceDetailsDto,
} from "@/types/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const SECTION_META: Record<
  LeanCanvasSection,
  { title: string; subtitle: string; badge: string }
> = {
  Problem: {
    title: "1. Problem",
    subtitle: "Топ-3 проблеми клієнтів",
    badge: "Проблема",
  },
  Solution: {
    title: "4. Solution",
    subtitle: "Ключові можливості продукту",
    badge: "Рішення",
  },
  KeyMetrics: {
    title: "8. Key Metrics",
    subtitle: "Ключові показники росту",
    badge: "Метрики",
  },
  UniqueValueProposition: {
    title: "3. Unique Value Proposition",
    subtitle: "Єдина чітка причина обрати вас",
    badge: "УЦП",
  },
  UnfairAdvantage: {
    title: "9. Unfair Advantage",
    subtitle: "Те, що складно скопіювати",
    badge: "Перевага",
  },
  Channels: {
    title: "5. Channels",
    subtitle: "Канали залучення клієнтів",
    badge: "Канали",
  },
  CustomerSegments: {
    title: "2. Customer Segments",
    subtitle: "Цільова аудиторія та early adopters",
    badge: "Сегменти",
  },
  CostStructure: {
    title: "7. Cost Structure",
    subtitle: "Основні витрати на розробку та залучення",
    badge: "Витрати",
  },
  RevenueStreams: {
    title: "6. Revenue Streams",
    subtitle: "Модель монетизації та джерела доходу",
    badge: "Доходи",
  },
};

interface CanvasBlockProps {
  section: LeanCanvasSection;
  items: LeanCanvasItemDto[];
  canEdit: boolean;
  className?: string;
  onCreate: (section: LeanCanvasSection, content: string) => Promise<void>;
  onUpdate: (itemId: string, content: string) => Promise<void>;
  onDelete: (itemId: string) => void;
}

function CanvasBlockCard({
  section,
  items,
  canEdit,
  className = "",
  onCreate,
  onUpdate,
  onDelete,
}: CanvasBlockProps) {
  const meta = SECTION_META[section];
  const [adding, setAdding] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  const handleAdd = async () => {
    const trimmed = newContent.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(section, trimmed);
      setNewContent("");
      setAdding(false);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item: LeanCanvasItemDto) => {
    setEditingId(item.id);
    setEditContent(item.content);
  };

  const handleSaveEdit = async (itemId: string) => {
    const trimmed = editContent.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onUpdate(itemId, trimmed);
      setEditingId(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`flex min-w-0 flex-col rounded-xl border bg-card p-3.5 shadow-xs transition-colors ${className}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold tracking-tight text-foreground">
            {meta.title}
          </h3>
          <p className="text-[11px] text-muted-foreground">{meta.subtitle}</p>
        </div>
        {canEdit && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="no-print h-6 w-6 shrink-0"
            title="Додати тезу"
            onClick={() => {
              setAdding((prev) => !prev);
              setNewContent("");
            }}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="group flex items-start justify-between gap-1.5 rounded-md border bg-muted/35 px-2.5 py-1.5 text-xs"
          >
            {editingId === item.id ? (
              <div className="flex w-full items-center gap-1">
                <Input
                  autoFocus
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveEdit(item.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="h-7 text-xs"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0 text-primary"
                  onClick={() => handleSaveEdit(item.id)}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0"
                  onClick={() => setEditingId(null)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <>
                <span className="leading-relaxed break-words">{item.content}</span>
                {canEdit && (
                  <div className="no-print flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                      title="Редагувати"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="Видалити"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ))}

        {adding && canEdit && (
          <div className="no-print mt-1 flex items-center gap-1">
            <Input
              autoFocus
              placeholder="Введіть тезу..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") setAdding(false);
              }}
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="icon"
              className="h-8 w-8 shrink-0"
              disabled={!newContent.trim() || submitting}
              onClick={handleAdd}
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 shrink-0"
              onClick={() => setAdding(false)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {items.length === 0 && !adding && (
          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed py-4 text-center text-[11px] text-muted-foreground">
            {canEdit ? "Натисніть + щоб додати тезу" : "Поки не заповнено"}
          </div>
        )}
      </div>
    </div>
  );
}

export function LeanCanvasPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();

  const { data: workspace } = useQuery({
    queryKey: ["workspace", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<WorkspaceDetailsDto>(`/workspaces/${workspaceId}`);
      return data;
    },
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["canvas", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<LeanCanvasItemDto[]>(`/workspaces/${workspaceId}/canvas`);
      return data;
    },
  });

  const canEdit =
    isOnline &&
    (workspace?.currentUserRole === "Founder" || workspace?.currentUserRole === "Member");

  const itemsBySection = useMemo(() => {
    const grouped: Record<LeanCanvasSection, LeanCanvasItemDto[]> = {
      Problem: [],
      Solution: [],
      KeyMetrics: [],
      UniqueValueProposition: [],
      UnfairAdvantage: [],
      Channels: [],
      CustomerSegments: [],
      CostStructure: [],
      RevenueStreams: [],
    };
    for (const item of items) {
      grouped[item.section].push(item);
    }
    return grouped;
  }, [items]);

  const createMutation = useMutation({
    mutationFn: async (payload: { section: LeanCanvasSection; content: string }) => {
      await api.post(`/workspaces/${workspaceId}/canvas`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["canvas", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося додати тезу");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { itemId: string; content: string }) => {
      await api.patch(`/workspaces/${workspaceId}/canvas/${payload.itemId}`, {
        content: payload.content,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["canvas", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося оновити тезу");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (itemId: string) => {
      await api.delete(`/workspaces/${workspaceId}/canvas/${itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["canvas", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Тезу видалено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося видалити тезу");
    },
  });

  const handleExportMarkdown = () => {
    const order: LeanCanvasSection[] = [
      "Problem",
      "CustomerSegments",
      "UniqueValueProposition",
      "Solution",
      "Channels",
      "RevenueStreams",
      "CostStructure",
      "KeyMetrics",
      "UnfairAdvantage",
    ];

    const lines: string[] = [
      `# Lean Canvas — ${workspace?.name ?? "StartupSpace"}`,
      "",
      workspace?.tagline ? `> ${workspace.tagline}` : "",
      "",
    ];

    for (const sec of order) {
      lines.push(`## ${SECTION_META[sec].title}`);
      const list = itemsBySection[sec];
      if (list.length === 0) {
        lines.push("- _(не заповнено)_");
      } else {
        for (const item of list) {
          lines.push(`- ${item.content}`);
        }
      }
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(workspace?.name ?? "lean-canvas").toLowerCase().replace(/\s+/g, "-")}-lean-canvas.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Lean Canvas експортовано у Markdown (.md)");
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Lean Canvas{workspace ? ` — ${workspace.name}` : ""}
            </h1>
            <Badge variant="secondary" className="no-print">
              {items.length} тез
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Односторінкова бізнес-модель стартапу: ключові гіпотези, цінність та монетизація
          </p>
        </div>
        <div className="no-print flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Експорт .md
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrintPdf}>
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Зберегти як PDF
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          {Array.from({ length: 7 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5 print:grid-cols-5">
          <CanvasBlockCard
            section="Problem"
            className="md:row-span-2 print:row-span-2"
            items={itemsBySection.Problem}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="Solution"
            items={itemsBySection.Solution}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="UniqueValueProposition"
            className="md:row-span-2 print:row-span-2"
            items={itemsBySection.UniqueValueProposition}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="UnfairAdvantage"
            items={itemsBySection.UnfairAdvantage}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="CustomerSegments"
            className="md:row-span-2 print:row-span-2"
            items={itemsBySection.CustomerSegments}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="KeyMetrics"
            items={itemsBySection.KeyMetrics}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />
          <CanvasBlockCard
            section="Channels"
            items={itemsBySection.Channels}
            canEdit={canEdit}
            onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
            onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
            onDelete={(itemId) => deleteMutation.mutate(itemId)}
          />

          <div className="grid grid-cols-1 gap-3 md:col-span-5 md:grid-cols-2 print:col-span-5 print:grid-cols-2">
            <CanvasBlockCard
              section="CostStructure"
              items={itemsBySection.CostStructure}
              canEdit={canEdit}
              onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
              onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
              onDelete={(itemId) => deleteMutation.mutate(itemId)}
            />
            <CanvasBlockCard
              section="RevenueStreams"
              items={itemsBySection.RevenueStreams}
              canEdit={canEdit}
              onCreate={(section, content) => createMutation.mutateAsync({ section, content })}
              onUpdate={(itemId, content) => updateMutation.mutateAsync({ itemId, content })}
              onDelete={(itemId) => deleteMutation.mutate(itemId)}
            />
          </div>
        </div>
      )}
    </div>
  );
}