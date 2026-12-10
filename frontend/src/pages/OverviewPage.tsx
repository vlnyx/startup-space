import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Copy,
  Flag,
  Rocket,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatLocalDate, formatLocalDateTime } from "@/lib/date";
import type {
  WorkspaceDetailsDto,
  WorkspaceDto,
  WorkspaceOverviewDto,
  WorkspaceStage,
} from "@/types/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function OverviewPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const queryClient = useQueryClient();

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

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [stage, setStage] = useState<WorkspaceStage>("Idea");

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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !workspaceId) return;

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

  const isFounder = workspace.currentUserRole === "Founder";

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

        <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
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
                <p className="text-xs text-muted-foreground">Учасників у команді: {workspace.members.length}</p>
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

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Мої активні задачі ({overview.myTasks.length})</CardTitle>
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
                  <p className="text-xs text-muted-foreground">На вас поки не призначено активних задач</p>
                ) : (
                  overview.myTasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                      <span className="truncate font-medium">{t.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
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
                    <div key={a.id} className="flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium">{a.userFullName}</span>{" "}
                        <span className="text-muted-foreground">({a.actionType}):</span>{" "}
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
      )}
    </div>
  );
}