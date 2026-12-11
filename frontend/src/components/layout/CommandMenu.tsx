import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CheckSquare,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Map,
  Moon,
  Plus,
  Rocket,
  Sun,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DocumentDto, TaskDto, WorkspaceDto } from "@/types/models";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentWorkspace?: WorkspaceDto;
  workspaces: WorkspaceDto[];
  onSelectWorkspace: (workspaceId: string) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  isOnline: boolean;
}

const NAV_ITEMS = [
  { label: "Overview", slug: "overview", icon: LayoutDashboard },
  { label: "Tasks", slug: "tasks", icon: CheckSquare },
  { label: "Roadmap", slug: "roadmap", icon: Map },
  { label: "Lean Canvas", slug: "canvas", icon: FolderKanban },
  { label: "Docs", slug: "docs", icon: FileText },
];

export function CommandMenu({
  open,
  onOpenChange,
  currentWorkspace,
  workspaces,
  onSelectWorkspace,
  theme,
  onToggleTheme,
  isOnline,
}: CommandMenuProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
    }
  }, [open]);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", currentWorkspace?.id],
    enabled: Boolean(currentWorkspace?.id && open),
    queryFn: async () => {
      const { data } = await api.get<TaskDto[]>(`/workspaces/${currentWorkspace!.id}/tasks`);
      return data;
    },
  });

  const { data: documents = [] } = useQuery({
    queryKey: ["docs", currentWorkspace?.id],
    enabled: Boolean(currentWorkspace?.id && open),
    queryFn: async () => {
      const { data } = await api.get<DocumentDto[]>(`/workspaces/${currentWorkspace!.id}/docs`);
      return data;
    },
  });

  const q = query.trim().toLowerCase();

  const canEdit =
    isOnline &&
    (currentWorkspace?.currentUserRole === "Founder" ||
      currentWorkspace?.currentUserRole === "Member");

  const filteredActions = useMemo(() => {
    const list: { id: string; label: string; icon: React.ComponentType<{ className?: string }>; run: () => void }[] = [
      {
        id: "toggle-theme",
        label: theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему",
        icon: theme === "dark" ? Sun : Moon,
        run: () => {
          onToggleTheme();
          onOpenChange(false);
        },
      },
    ];

    if (currentWorkspace && canEdit) {
      list.unshift({
        id: "create-task",
        label: "Створити нову задачу",
        icon: Plus,
        run: () => {
          navigate(`/w/${currentWorkspace.id}/tasks?create=1`);
          onOpenChange(false);
        },
      });
    }

    if (!q) return list;
    return list.filter((a) => a.label.toLowerCase().includes(q));
  }, [theme, onToggleTheme, onOpenChange, currentWorkspace, canEdit, navigate, q]);

  const filteredNav = useMemo(() => {
    if (!currentWorkspace) return [];
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [currentWorkspace, q]);

  const filteredTasks = useMemo(() => {
    if (!currentWorkspace || !q) return [];
    return tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          (t.milestoneTitle && t.milestoneTitle.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [currentWorkspace, tasks, q]);

  const filteredDocs = useMemo(() => {
    if (!currentWorkspace || !q) return [];
    return documents
      .filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.contentMarkdown.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [currentWorkspace, documents, q]);

  const filteredWorkspaces = useMemo(() => {
    if (!q) return workspaces;
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.tagline.toLowerCase().includes(q) ||
        w.stage.toLowerCase().includes(q)
    );
  }, [workspaces, q]);

  const handleEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;

    if (filteredActions.length > 0) {
      filteredActions[0].run();
    } else if (filteredNav.length > 0 && currentWorkspace) {
      navigate(`/w/${currentWorkspace.id}/${filteredNav[0].slug}`);
      onOpenChange(false);
    } else if (filteredTasks.length > 0 && currentWorkspace) {
      navigate(`/w/${currentWorkspace.id}/tasks?taskId=${filteredTasks[0].id}`);
      onOpenChange(false);
    } else if (filteredDocs.length > 0 && currentWorkspace) {
      navigate(`/w/${currentWorkspace.id}/docs?docId=${filteredDocs[0].id}`);
      onOpenChange(false);
    } else if (filteredWorkspaces.length > 0) {
      const target = filteredWorkspaces[0];
      onSelectWorkspace(target.id);
      navigate(`/w/${target.id}/overview`);
      onOpenChange(false);
    }
  };

  const hasAnyResult =
    filteredActions.length > 0 ||
    filteredNav.length > 0 ||
    filteredTasks.length > 0 ||
    filteredDocs.length > 0 ||
    filteredWorkspaces.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Command Palette (Ctrl+K)</DialogTitle>
          <DialogDescription>
            Швидкі дії, перехід між розділами, пошук задач і документів
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            autoFocus
            placeholder="Введіть команду, назву розділу, задачі або документа..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleEnter}
          />
          <div className="max-h-72 overflow-y-auto space-y-3">
            {filteredActions.length > 0 && (
              <div className="space-y-1">
                <div className="px-2 text-xs font-medium text-muted-foreground">Швидкі дії</div>
                {filteredActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={action.run}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span>{action.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredNav.length > 0 && currentWorkspace && (
              <div className="space-y-1">
                <div className="px-2 text-xs font-medium text-muted-foreground">Навігація</div>
                {filteredNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => {
                        navigate(`/w/${currentWorkspace.id}/${item.slug}`);
                        onOpenChange(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredTasks.length > 0 && currentWorkspace && (
              <div className="space-y-1">
                <div className="px-2 text-xs font-medium text-muted-foreground">Задачі</div>
                {filteredTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      navigate(`/w/${currentWorkspace.id}/tasks?taskId=${t.id}`);
                      onOpenChange(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CheckSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t.title}</span>
                    </span>
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {t.status}
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            {filteredDocs.length > 0 && currentWorkspace && (
              <div className="space-y-1">
                <div className="px-2 text-xs font-medium text-muted-foreground">Документи</div>
                {filteredDocs.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      navigate(`/w/${currentWorkspace.id}/docs?docId=${d.id}`);
                      onOpenChange(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{d.title}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {d.authorName}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {filteredWorkspaces.length > 0 && (
              <div className="space-y-1">
                <div className="px-2 text-xs font-medium text-muted-foreground">Стартапи</div>
                {filteredWorkspaces.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(w.id);
                      navigate(`/w/${w.id}/overview`);
                      onOpenChange(false);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Rocket className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{w.name}</span>
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      {w.stage}
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            {!hasAnyResult && (
              <p className="py-6 text-center text-sm text-muted-foreground">Нічого не знайдено.</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}