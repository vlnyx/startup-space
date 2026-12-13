import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  Globe,
  RefreshCw,
  Rocket,
  Share2,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatLocalDate, formatLocalDateTime } from "@/lib/date";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { TasksStatusChart } from "@/components/overview/TasksStatusChart";
import type {
  ShareSettingsDto,
  TaskDto,
  WorkspaceDetailsDto,
  WorkspaceDto,
  WorkspaceOverviewDto,
  WorkspaceStage,
} from "@/types/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ACTION_LABELS: Record<string, string> = {
  CreatedTask: "створив(ла) задачу",
  UpdatedTask: "оновив(ла) задачу",
  MovedTask: "перемістив(ла) задачу",
  DeletedTask: "видалив(ла) задачу",
  CommentedTask: "прокоментував(ла)",
  CreatedMilestone: "створив(ла) етап",
  UpdatedMilestone: "оновив(ла) етап",
  DeletedMilestone: "видалив(ла) етап",
  UpdatedLeanCanvas: "оновив(ла) Lean Canvas",
  CreatedDocument: "створив(ла) документ",
  UpdatedDocument: "оновив(ла) документ",
  DeletedDocument: "видалив(ла) документ",
  UpdatedShareLink: "змінив(ла) публічний доступ",
};

export function OverviewPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setActiveWorkspaceId = useWorkspaceStore((s) => s.setActiveWorkspaceId);
  const isOnline = useOnlineStatus();

  const { data: workspace } = useQuery({
    queryKey: ["workspace", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<WorkspaceDetailsDto>(`/workspaces/${workspaceId}`);
      return data;
    },
  });

  const { data: overview } = useQuery({
    queryKey: ["overview", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<WorkspaceOverviewDto>(`/workspaces/${workspaceId}/overview`);
      return data;
    },
  });

  const { data: workspaceTasks = [] } = useQuery({
    queryKey: ["tasks", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<TaskDto[]>(`/workspaces/${workspaceId}/tasks`);
      return data;
    },
  });

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [stage, setStage] = useState<WorkspaceStage>("Idea");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name);
      setTagline(workspace.tagline);
      setStage(workspace.stage);
    }
  }, [workspace]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.patch<WorkspaceDto>(`/workspaces/${workspaceId}`, {
        name,
        tagline,
        stage,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Налаштування стартапу оновлено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Недостатньо прав (потрібна роль Founder)");
    },
  });

  const shareMutation = useMutation({
    mutationFn: async (payload: { isPublicEnabled: boolean; regenerateToken?: boolean }) => {
      const { data } = await api.post<ShareSettingsDto>(
        `/workspaces/${workspaceId}/share`,
        payload
      );
      return data;
    },
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      if (variables.regenerateToken) {
        toast.success("Токен публічного посилання перегенеровано");
      } else {
        toast.success(
          res.isPublicEnabled
            ? "Публічний доступ для інвесторів увімкнено"
            : "Публічний доступ вимкнено"
        );
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося оновити налаштування доступу");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/workspaces/${workspaceId}`);
    },
    onSuccess: async () => {
      const deletedName = workspace?.name ?? "Стартап";
      setDeleteOpen(false);
      setActiveWorkspaceId(null);
      queryClient.removeQueries({ queryKey: ["workspace", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      toast.success(`Стартап "${deletedName}" видалено`);
      navigate("/", { replace: true });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося видалити стартап");
    },
  });

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !workspaceId || !isOnline) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      await api.post(`/workspaces/${workspaceId}/avatar`, formData);
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      toast.success("Логотип стартапу оновлено");
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Помилка завантаження файлу");
    }
  };

  if (!workspace) return null;

  const isFounder = isOnline && workspace.currentUserRole === "Founder";
  const fullShareUrl = `${window.location.origin}/share/${workspace.publicShareToken}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar className="h-14 w-14 rounded-xl border">
            {workspace.avatarPath && <AvatarImage src={workspace.avatarPath} alt={workspace.name} />}
            <AvatarFallback className="rounded-xl text-base font-semibold">
              {workspace.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{workspace.name}</h1>
              <Badge>{workspace.stage}</Badge>
              <Badge variant="outline">{workspace.currentUserRole}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{workspace.tagline || "Слоган ще не вказано"}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isFounder && (
            <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
              <Share2 className="mr-1.5 h-3.5 w-3.5" />
              Поділитися проєктом
            </Button>
          )}

          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5">
            <span className="text-xs text-muted-foreground">Invite Code:</span>
            <code className="font-mono text-sm font-semibold">{workspace.inviteCode}</code>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => {
                navigator.clipboard.writeText(workspace.inviteCode);
                toast.success("Інвайт-код скопійовано");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {overview && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Rocket className="h-3.5 w-3.5" />
                  Поточна стадія
                </CardDescription>
                <CardTitle className="text-xl">{overview.stage}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Учасників у команді: {workspace.members.length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Загальний прогрес задач
                </CardDescription>
                <CardTitle className="text-xl">{overview.overallProgressPercent}%</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${overview.overallProgressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Виконано {overview.doneTasks} із {overview.totalTasks} задач
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Flag className="h-3.5 w-3.5" />
                  Найближчий Milestone
                </CardDescription>
                <CardTitle className="truncate text-base">
                  {overview.nearestActiveMilestone?.title ?? "Немає активних етапів"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {overview.nearestActiveMilestone ? (
                  <p className="text-xs text-muted-foreground">
                    Дедлайн: {formatLocalDate(overview.nearestActiveMilestone.dueDateUtc)} (
                    {overview.nearestActiveMilestone.progressPercent}%)
                  </p>
                ) : (
                  <Link
                    to={`/w/${workspaceId}/roadmap`}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Створити етап <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>

          <TasksStatusChart tasks={workspaceTasks} />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    Мої активні задачі ({overview.myTasks.length})
                  </CardTitle>
                  <Link
                    to={`/w/${workspaceId}/tasks`}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Усі задачі <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {overview.myTasks.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    На вас поки не призначено активних задач
                  </p>
                ) : (
                  overview.myTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium">{t.title}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {t.status}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {t.priority}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4" />
                  Остання активність команди
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {overview.recentActivities.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Подій ще немає</p>
                ) : (
                  overview.recentActivities.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium">{a.userFullName}</span>{" "}
                        <span className="text-muted-foreground">
                          {ACTION_LABELS[a.actionType] ?? a.actionType}:
                        </span>{" "}
                        <span className="font-medium">{a.entityTitle}</span>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatLocalDateTime(a.createdAtUtc)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Команда ({workspace.members.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {workspace.members.map((m) => (
            <div key={m.userId} className="flex items-center justify-between rounded-md border px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{m.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {m.email}
                  {m.roleTitle ? ` • ${m.roleTitle}` : ""}
                </p>
              </div>
              <Badge variant={m.role === "Founder" ? "default" : "secondary"}>{m.role}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {isFounder && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Налаштування воркспейсу (Founder)</CardTitle>
              <CardDescription>Редагування профілю стартапу та завантаження логотипа</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Логотип стартапу</Label>
                <div className="flex items-center gap-3">
                  <Label
                    htmlFor="avatar-upload"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"
                  >
                    <Upload className="h-4 w-4" />
                    Завантажити зображення
                  </Label>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Назва</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Слоган</Label>
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Стадія</Label>
                <Select value={stage} onValueChange={(v) => setStage(v as WorkspaceStage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Idea">Idea</SelectItem>
                    <SelectItem value="Validation">Validation</SelectItem>
                    <SelectItem value="Mvp">MVP</SelectItem>
                    <SelectItem value="Launch">Launch</SelectItem>
                    <SelectItem value="Growth">Growth</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending}>
                Зберегти зміни
              </Button>
            </CardContent>
          </Card>

          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Небезпечна зона</CardTitle>
              <CardDescription>
                Видалення стартапу назавжди знищить робочий простір та всі пов&apos;язані дані для всієї команди.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Видалити стартап
              </Button>
            </CardContent>
          </Card>

          <Dialog open={shareOpen} onOpenChange={setShareOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" />
                  Поділитися проєктом з інвесторами
                </DialogTitle>
                <DialogDescription>
                  Публічне read-only посилання відкриває Lean Canvas та дорожню карту проєкту без реєстрації (без email учасників і внутрішніх задач).
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">Публічний доступ за посиланням</p>
                    <p className="text-xs text-muted-foreground">
                      {workspace.isPublicEnabled
                        ? "Посилання активне — доступне для перегляду"
                        : "Доступ закрито — сторінка повертає 404"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={workspace.isPublicEnabled}
                    disabled={shareMutation.isPending}
                    onClick={() =>
                      shareMutation.mutate({ isPublicEnabled: !workspace.isPublicEnabled })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                      workspace.isPublicEnabled ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <span
                      className={`pointer-events-none block h-5 w-5 rounded-full bg-background shadow-xs transition-transform ${
                        workspace.isPublicEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <Label>Посилання для інвесторів і менторів</Label>
                  <div className="flex items-center gap-2">
                    <Input readOnly value={fullShareUrl} className="font-mono text-xs" />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      title="Скопіювати посилання"
                      onClick={() => {
                        navigator.clipboard.writeText(fullShareUrl);
                        toast.success("Публічне посилання скопійовано");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    {workspace.isPublicEnabled && (
                      <a
                        href={`/share/${workspace.publicShareToken}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Відкрити у новій вкладці"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:bg-accent"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">
                    Старе посилання перестане працювати після оновлення токена.
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={shareMutation.isPending}
                    onClick={() =>
                      shareMutation.mutate({
                        isPublicEnabled: workspace.isPublicEnabled,
                        regenerateToken: true,
                      })
                    }
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Оновити токен
                  </Button>
                </div>
              </div>

              <DialogFooter>
                <Button onClick={() => setShareOpen(false)}>Готово</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Видалити &quot;{workspace.name}&quot;?</DialogTitle>
                <DialogDescription>
                  Цю дію неможливо скасувати. Усі учасники втратять доступ до цього воркспейсу.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                  Скасувати
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Видалення..." : "Видалити назавжди"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}