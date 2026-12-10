import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Trash2, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import type { WorkspaceDetailsDto, WorkspaceDto, WorkspaceStage } from "@/types/models";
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

export function OverviewPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setActiveWorkspaceId = useWorkspaceStore((s) => s.setActiveWorkspaceId);

  const { data: workspace } = useQuery({
    queryKey: ["workspace", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<WorkspaceDetailsDto>(`/workspaces/${workspaceId}`);
      return data;
    },
  });

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [stage, setStage] = useState<WorkspaceStage>("Idea");
  const [deleteOpen, setDeleteOpen] = useState(false);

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
      toast.success("Налаштування стартапу оновлено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Недостатньо прав (потрібна роль Founder)");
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
    <div className="mx-auto max-w-3xl space-y-6">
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
                  {m.email}{m.roleTitle ? ` · ${m.roleTitle}` : ""}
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
                Видалення стартапу назавжди знищить робочий простір та всі пов'язані дані для всієї команди.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Видалити стартап
              </Button>
            </CardContent>
          </Card>

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Видалити "{workspace.name}"?</DialogTitle>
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