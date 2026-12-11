import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Flag, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatLocalDate, toDateInputValue, toUtcIsoFromDateInput } from "@/lib/date";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { MilestoneDto, MilestoneStatus, WorkspaceDetailsDto } from "@/types/models";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  Planned: "Planned",
  Active: "Active",
  Completed: "Completed",
};

const STATUS_VARIANTS: Record<MilestoneStatus, "secondary" | "default" | "outline"> = {
  Planned: "secondary",
  Active: "default",
  Completed: "outline",
};

export function RoadmapPage() {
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

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ["milestones", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<MilestoneDto[]>(`/workspaces/${workspaceId}/milestones`);
      return data;
    },
  });

  const canEdit =
    isOnline &&
    (workspace?.currentUserRole === "Founder" || workspace?.currentUserRole === "Member");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MilestoneDto | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<MilestoneStatus>("Planned");

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    const defaultDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    setDueDate(toDateInputValue(defaultDate));
    setStatus("Planned");
    setDialogOpen(true);
  };

  const openEdit = (m: MilestoneDto) => {
    setEditing(m);
    setTitle(m.title);
    setDescription(m.description);
    setDueDate(toDateInputValue(m.dueDateUtc));
    setStatus(m.status);
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const dueDateUtc = toUtcIsoFromDateInput(dueDate) ?? new Date().toISOString();
      if (editing) {
        await api.patch(`/workspaces/${workspaceId}/milestones/${editing.id}`, {
          title,
          description,
          dueDateUtc,
          status,
        });
      } else {
        await api.post(`/workspaces/${workspaceId}/milestones`, {
          title,
          description,
          dueDateUtc,
          status,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      setDialogOpen(false);
      toast.success(editing ? "Етап оновлено" : "Етап створено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося зберегти етап");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/workspaces/${workspaceId}/milestones/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      toast.success("Етап видалено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося видалити етап");
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Roadmap &amp; Milestones</h1>
          <p className="text-sm text-muted-foreground">
            Ключові етапи запуску продукту та автоматичний прогрес за задачами
          </p>
        </div>

        {canEdit && (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Новий етап
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : milestones.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Flag className="mb-3 h-8 w-8 text-muted-foreground" />
            <h3 className="text-base font-semibold">Дорожня карта ще порожня</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Додайте перший Milestone (наприклад, «Прототип Figma» або «Закрита бета») і прив&apos;яжіть до нього задачі.
            </p>
            {canEdit && (
              <Button className="mt-4" onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Створити перший Milestone
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {milestones.map((m) => (
            <Card key={m.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{m.title}</CardTitle>
                      <Badge variant={STATUS_VARIANTS[m.status]}>{STATUS_LABELS[m.status]}</Badge>
                    </div>
                    {m.description && <CardDescription>{m.description}</CardDescription>}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatLocalDate(m.dueDateUtc)}
                    </span>
                    {canEdit && (
                      <>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteMutation.mutate(m.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Виконано {m.doneTasks} із {m.totalTasks} задач
                  </span>
                  <span className="font-semibold text-foreground">{m.progressPercent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${m.progressPercent}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Редагувати Milestone" : "Новий Milestone"}</DialogTitle>
            <DialogDescription>Задайте назву, опис, дедлайн та поточний статус етапу</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Назва етапу</Label>
              <Input
                placeholder="Наприклад, MVP Реліз"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Опис</Label>
              <Textarea
                rows={3}
                placeholder="Ключові цілі та критерії готовності..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Дедлайн</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Статус</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as MilestoneStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Planned">Planned</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Скасувати
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!canEdit || !title.trim() || !dueDate || saveMutation.isPending}
            >
              {editing ? "Зберегти" : "Створити"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}