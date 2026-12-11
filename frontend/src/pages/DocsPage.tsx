import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Eye, FileText, Pencil, Plus, Printer, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/date";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { DocumentDto, WorkspaceDetailsDto } from "@/types/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const DEFAULT_TEMPLATE = `# Назва документа

Короткий опис мети документа або ключових висновків.

## Основні тези
- Пункт 1
- Пункт 2

## Наступні кроки
1. Перевірити гіпотезу з клієнтами
2. Оновити дорожню карту
`;

export function DocsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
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

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["docs", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<DocumentDto[]>(`/workspaces/${workspaceId}/docs`);
      return data;
    },
  });

  const canEdit =
    isOnline &&
    (workspace?.currentUserRole === "Founder" || workspace?.currentUserRole === "Member");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [contentMarkdown, setContentMarkdown] = useState("");
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("preview");
  const syncedDocIdRef = useRef<string | null>(null);

  const activeDoc =
    documents.find((d) => d.id === selectedId) ?? documents[0] ?? null;

  useEffect(() => {
    const docId = searchParams.get("docId");
    if (docId && documents.some((d) => d.id === docId)) {
      syncedDocIdRef.current = null;
      setSelectedId(docId);
      setActiveTab("preview");
      const next = new URLSearchParams(searchParams);
      next.delete("docId");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, documents]);

  useEffect(() => {
    if (!activeDoc) {
      syncedDocIdRef.current = null;
      setSelectedId(null);
      setTitle("");
      setContentMarkdown("");
      return;
    }

    if (selectedId !== activeDoc.id) {
      setSelectedId(activeDoc.id);
    }

    if (syncedDocIdRef.current !== activeDoc.id) {
      syncedDocIdRef.current = activeDoc.id;
      setTitle(activeDoc.title);
      setContentMarkdown(activeDoc.contentMarkdown);
      setActiveTab("preview");
    }
  }, [activeDoc, selectedId]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<DocumentDto>(`/workspaces/${workspaceId}/docs`, {
        title: "Новий документ",
        contentMarkdown: DEFAULT_TEMPLATE,
      });
      return data;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<DocumentDto[]>(["docs", workspaceId], (old = []) => [
        created,
        ...old.filter((d) => d.id !== created.id),
      ]);
      syncedDocIdRef.current = created.id;
      setSelectedId(created.id);
      setTitle(created.title);
      setContentMarkdown(created.contentMarkdown);
      setActiveTab("edit");
      queryClient.invalidateQueries({ queryKey: ["docs", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Документ створено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося створити документ");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!activeDoc) return null;
      const { data } = await api.patch<DocumentDto>(
        `/workspaces/${workspaceId}/docs/${activeDoc.id}`,
        {
          title,
          contentMarkdown,
        }
      );
      return data;
    },
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData<DocumentDto[]>(["docs", workspaceId], (old = []) =>
          old.map((d) => (d.id === updated.id ? updated : d))
        );
        syncedDocIdRef.current = updated.id;
        setTitle(updated.title);
        setContentMarkdown(updated.contentMarkdown);
        setActiveTab("preview");
      }
      queryClient.invalidateQueries({ queryKey: ["docs", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Документ збережено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося зберегти документ");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (docId: string) => {
      await api.delete(`/workspaces/${workspaceId}/docs/${docId}`);
      return docId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<DocumentDto[]>(["docs", workspaceId], (old = []) =>
        old.filter((d) => d.id !== deletedId)
      );
      syncedDocIdRef.current = null;
      setSelectedId(null);
      setActiveTab("preview");
      queryClient.invalidateQueries({ queryKey: ["docs", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Документ видалено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося видалити документ");
    },
  });

  const handlePrintDocument = () => {
    setActiveTab("preview");
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const hasUnsavedChanges =
    Boolean(activeDoc) &&
    (title !== activeDoc!.title || contentMarkdown !== activeDoc!.contentMarkdown);

  return (
    <div className="print-reset flex h-full flex-col gap-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Docs Hub</h1>
          <p className="text-sm text-muted-foreground">
            База знань стартапу: інтерв&apos;ю з користувачами, нотатки, специфікації та пітч-матеріали
          </p>
        </div>

        {canEdit && (
          <Button
            size="sm"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Новий документ
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
          <Skeleton className="h-[460px] w-full rounded-xl" />
          <Skeleton className="h-[460px] w-full rounded-xl" />
        </div>
      ) : documents.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border bg-card p-10 text-center">
          <FileText className="mb-3 h-9 w-9 text-muted-foreground" />
          <h3 className="text-base font-semibold">Документів ще немає</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Створіть перший Markdown-документ для нотаток продукту, результатів інтерв&apos;ю чи технічного опису.
          </p>
          {canEdit && (
            <Button className="mt-4" onClick={() => createMutation.mutate()}>
              <Plus className="mr-1.5 h-4 w-4" />
              Створити документ
            </Button>
          )}
        </div>
      ) : (
        <div className="print-reset grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
          <div className="no-print flex flex-col gap-1.5 overflow-y-auto rounded-xl border bg-card p-2.5">
            <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
              Документи ({documents.length})
            </div>
            {documents.map((doc) => {
              const isSelected = activeDoc?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    syncedDocIdRef.current = null;
                    setSelectedId(doc.id);
                    setActiveTab("preview");
                  }}
                  className={`flex flex-col items-start rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/50 text-foreground"
                  }`}
                >
                  <span className="line-clamp-1 text-sm font-medium">{doc.title}</span>
                  <span className="mt-1 text-[11px] text-muted-foreground">
                    {doc.authorName} · {formatLocalDateTime(doc.updatedAtUtc)}
                  </span>
                </button>
              );
            })}
          </div>

          {activeDoc && (
            <div className="print-reset flex min-h-0 flex-col rounded-xl border bg-card p-4">
              <div className="hidden print:block mb-4 border-b pb-2">
                <h1 className="text-2xl font-bold">{title}</h1>
                <p className="text-xs text-muted-foreground">
                  Автор: {activeDoc.authorName} · Оновлено: {formatLocalDateTime(activeDoc.updatedAtUtc)}
                </p>
              </div>

              <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <Input
                  value={title}
                  disabled={!canEdit}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Назва документа..."
                  className="h-9 max-w-md font-semibold"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrintDocument}
                    title="Роздрукувати або зберегти в PDF"
                  >
                    <Printer className="mr-1.5 h-3.5 w-3.5" />
                    Друк
                  </Button>
                  {canEdit && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => updateMutation.mutate()}
                        disabled={!title.trim() || !hasUnsavedChanges || updateMutation.isPending}
                      >
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                        Зберегти
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        title="Видалити документ"
                        onClick={() => deleteMutation.mutate(activeDoc.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <Tabs
                value={canEdit ? activeTab : "preview"}
                onValueChange={(v) => setActiveTab(v as "edit" | "preview")}
                className="print-reset flex min-h-0 flex-1 flex-col"
              >
                <div className="no-print mb-2 flex items-center justify-between">
                  <TabsList>
                    <TabsTrigger value="preview" className="gap-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </TabsTrigger>
                    {canEdit && (
                      <TabsTrigger value="edit" className="gap-1.5 text-xs">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </TabsTrigger>
                    )}
                  </TabsList>
                  <span className="text-[11px] text-muted-foreground">
                    Оновлено: {formatLocalDateTime(activeDoc.updatedAtUtc)}
                  </span>
                </div>

                {canEdit && (
                  <TabsContent value="edit" className="no-print mt-0 flex min-h-0 flex-1 flex-col">
                    <Textarea
                      value={contentMarkdown}
                      onChange={(e) => setContentMarkdown(e.target.value)}
                      placeholder="Пишіть нотатки у форматі Markdown..."
                      className="min-h-[360px] flex-1 resize-none font-mono text-xs leading-relaxed"
                    />
                  </TabsContent>
                )}

                <TabsContent value="preview" className="print-reset mt-0 min-h-0 flex-1 overflow-y-auto">
                  <div className="print-reset min-h-[360px] rounded-lg border bg-background/50 p-5 text-sm leading-relaxed">
                    {contentMarkdown.trim() ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => (
                            <h1 className="mb-3 mt-1 border-b pb-1.5 text-xl font-bold">
                              {children}
                            </h1>
                          ),
                          h2: ({ children }) => (
                            <h2 className="mb-2 mt-5 text-lg font-semibold">{children}</h2>
                          ),
                          h3: ({ children }) => (
                            <h3 className="mb-1.5 mt-4 text-base font-semibold">{children}</h3>
                          ),
                          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                          ul: ({ children }) => (
                            <ul className="mb-3 list-disc space-y-1 pl-5">{children}</ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="mb-3 list-decimal space-y-1 pl-5">{children}</ol>
                          ),
                          blockquote: ({ children }) => (
                            <blockquote className="my-3 border-l-2 border-primary pl-3 italic text-muted-foreground">
                              {children}
                            </blockquote>
                          ),
                          code: ({ children }) => (
                            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                              {children}
                            </code>
                          ),
                          pre: ({ children }) => (
                            <pre className="my-3 overflow-x-auto rounded-lg border bg-muted p-3 font-mono text-xs">
                              {children}
                            </pre>
                          ),
                          table: ({ children }) => (
                            <div className="my-3 overflow-x-auto">
                              <table className="w-full border-collapse border text-xs">
                                {children}
                              </table>
                            </div>
                          ),
                          th: ({ children }) => (
                            <th className="border bg-muted px-2.5 py-1.5 text-left font-semibold">
                              {children}
                            </th>
                          ),
                          td: ({ children }) => (
                            <td className="border px-2.5 py-1.5">{children}</td>
                          ),
                          a: ({ href, children }) => (
                            <a
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary underline"
                            >
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {contentMarkdown}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-xs text-muted-foreground">Документ порожній.</p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>
      )}
    </div>
  );
}