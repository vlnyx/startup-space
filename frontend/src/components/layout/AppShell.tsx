import { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckSquare,
  ChevronsUpDown,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Plus,
  Rocket,
  Search,
  Sun,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useTheme } from "@/hooks/useTheme";
import type { TaskDto, WorkspaceDto, WorkspaceStage } from "@/types/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { label: "Overview", slug: "overview", icon: LayoutDashboard },
  { label: "Tasks", slug: "tasks", icon: CheckSquare },
  { label: "Roadmap", slug: "roadmap", icon: Map },
  { label: "Lean Canvas", slug: "canvas", icon: FolderKanban },
  { label: "Docs", slug: "docs", icon: FileText },
];

export function AppShell() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspaceStore();
  const { theme, toggleTheme } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [newStage, setNewStage] = useState<WorkspaceStage>("Idea");
  const [inviteCode, setInviteCode] = useState("");

  const { data: workspaces = [], isLoading } = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const { data } = await api.get<WorkspaceDto[]>("/workspaces");
      return data;
    },
  });

  const currentWorkspace =
    workspaces.find((w) => w.id === (workspaceId ?? activeWorkspaceId)) ?? workspaces[0];

  const { data: workspaceTasks = [] } = useQuery({
    queryKey: ["tasks", currentWorkspace?.id],
    enabled: Boolean(currentWorkspace?.id && searchOpen),
    queryFn: async () => {
      const { data } = await api.get<TaskDto[]>(`/workspaces/${currentWorkspace!.id}/tasks`);
      return data;
    },
  });

  useEffect(() => {
    if (currentWorkspace && currentWorkspace.id !== activeWorkspaceId) {
      setActiveWorkspaceId(currentWorkspace.id);
    }
    if (!isLoading && workspaces.length > 0 && !workspaceId) {
      navigate(`/w/${workspaces[0].id}/overview`, { replace: true });
    }
  }, [currentWorkspace, activeWorkspaceId, setActiveWorkspaceId, isLoading, workspaces, workspaceId, navigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredNavItems = useMemo(() => {
    if (!currentWorkspace) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [currentWorkspace, searchQuery]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !currentWorkspace) return [];
    return workspaceTasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          (t.milestoneTitle && t.milestoneTitle.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [workspaceTasks, searchQuery, currentWorkspace]);

  const filteredWorkspaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.tagline.toLowerCase().includes(q) ||
        w.stage.toLowerCase().includes(q)
    );
  }, [workspaces, searchQuery]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<WorkspaceDto>("/workspaces", {
        name: newName,
        tagline: newTagline,
        stage: newStage,
      });
      return data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setCreateOpen(false);
      setNewName("");
      setNewTagline("");
      setNewStage("Idea");
      setActiveWorkspaceId(created.id);
      navigate(`/w/${created.id}/overview`);
      toast.success(`Стартап "${created.name}" створено`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося створити стартап");
    },
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<WorkspaceDto>(`/workspaces/join/${inviteCode.trim()}`);
      return data;
    },
    onSuccess: (joined) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setJoinOpen(false);
      setInviteCode("");
      setActiveWorkspaceId(joined.id);
      navigate(`/w/${joined.id}/overview`);
      toast.success(`Ви приєдналися до "${joined.name}"`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Невірний інвайт-код");
    },
  });

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      logout();
      navigate("/login");
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    if (filteredNavItems.length > 0 && currentWorkspace) {
      navigate(`/w/${currentWorkspace.id}/${filteredNavItems[0].slug}`);
      setSearchOpen(false);
      setSearchQuery("");
    } else if (filteredTasks.length > 0 && currentWorkspace) {
      navigate(`/w/${currentWorkspace.id}/tasks`);
      setSearchOpen(false);
      setSearchQuery("");
    } else if (filteredWorkspaces.length > 0) {
      const target = filteredWorkspaces[0];
      setActiveWorkspaceId(target.id);
      navigate(`/w/${target.id}/overview`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  const SidebarContent = () => (
    <div className="flex h-full w-[240px] flex-col bg-sidebar text-sidebar-foreground">
      <div className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center justify-between rounded-md border border-input bg-background px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="h-7 w-7 rounded-md shrink-0">
                {currentWorkspace?.avatarPath && (
                  <AvatarImage src={currentWorkspace.avatarPath} alt={currentWorkspace.name} />
                )}
                <AvatarFallback className="rounded-md bg-primary/10 text-primary text-xs font-semibold">
                  {currentWorkspace ? currentWorkspace.name.slice(0, 2).toUpperCase() : <Rocket className="h-3.5 w-3.5" />}
                </AvatarFallback>
              </Avatar>
              <div className="truncate">
                <div className="truncate text-sm font-medium leading-none">
                  {currentWorkspace ? currentWorkspace.name : "Оберіть стартап"}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {currentWorkspace ? `${currentWorkspace.stage} · ${currentWorkspace.currentUserRole}` : "Немає проєктів"}
                </div>
              </div>
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[216px]" align="start">
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              Ваші стартапи
            </div>
            {workspaces.map((w) => (
              <DropdownMenuItem
                key={w.id}
                onClick={() => {
                  setActiveWorkspaceId(w.id);
                  setMobileOpen(false);
                  navigate(`/w/${w.id}/overview`);
                }}
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate">{w.name}</span>
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  {w.currentUserRole}
                </Badge>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Створити стартап
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setJoinOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Увійти за інвайт-кодом
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="px-3 pb-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSearchQuery("");
            setSearchOpen(true);
          }}
          className="w-full justify-between text-muted-foreground font-normal h-8"
        >
          <span className="flex items-center gap-2 text-xs">
            <Search className="h-3.5 w-3.5" />
            Пошук...
          </span>
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            Ctrl K
          </kbd>
        </Button>
      </div>

      <Separator />

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {currentWorkspace ? (
          NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const to = `/w/${currentWorkspace.id}/${item.slug}`;
            const isActive = location.pathname === to;
            return (
              <Link
                key={item.slug}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })
        ) : (
          <div className="px-2 py-4 text-xs text-muted-foreground">
            Створіть перший стартап або введіть інвайт-код команди.
          </div>
        )}
      </nav>

      <Separator />

      <div className="p-3 space-y-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="w-full justify-start gap-2.5 text-muted-foreground hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === "dark" ? "Світла тема" : "Темна тема"}
        </Button>

        <div className="flex items-center justify-between rounded-md border px-2.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">{user?.fullName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={handleLogout} title="Вийти">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="print-reset flex h-screen overflow-hidden bg-background text-foreground">
      <aside className="no-print hidden md:flex md:w-[240px] md:shrink-0 md:border-r">
        <SidebarContent />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="no-print w-[240px] p-0">
          <SheetTitle className="sr-only">Меню навігації</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <div className="print-reset flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="no-print flex h-12 shrink-0 items-center justify-between border-b px-4 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-sm font-semibold truncate">
            {currentWorkspace?.name ?? "StartupSpace"}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSearchQuery("");
              setSearchOpen(true);
            }}
          >
            <Search className="h-4 w-4" />
          </Button>
        </header>

        <main className="print-reset flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6">
          {!isLoading && workspaces.length === 0 ? (
            <div className="mx-auto mt-16 max-w-md rounded-xl border bg-card p-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Rocket className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold">Ласкаво просимо до StartupSpace</h2>
              <p className="text-sm text-muted-foreground">
                Створіть робочий простір для свого стартапу або приєднайтеся до команди за інвайт-кодом.
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Створити стартап
                </Button>
                <Button variant="outline" onClick={() => setJoinOpen(true)}>
                  <UserPlus className="mr-2 h-4 w-4" /> Інвайт-код
                </Button>
              </div>
            </div>
          ) : (
            <div key={location.pathname} className="page-transition h-full">
              <Outlet />
            </div>
          )}
        </main>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Швидкий перехід</DialogTitle>
            <DialogDescription>Пошук за розділами, задачами та стартапами</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              autoFocus
              placeholder="Введіть назву розділу, задачі або стартапу..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
            <div className="max-h-64 overflow-y-auto space-y-3">
              {filteredNavItems.length > 0 && currentWorkspace && (
                <div className="space-y-1">
                  <div className="px-2 text-xs font-medium text-muted-foreground">Навігація</div>
                  {filteredNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          navigate(`/w/${currentWorkspace.id}/${item.slug}`);
                          setSearchOpen(false);
                          setSearchQuery("");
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
                        navigate(`/w/${currentWorkspace.id}/tasks`);
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <CheckSquare className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="truncate">{t.title}</span>
                      </span>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {t.status}
                      </Badge>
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
                        setActiveWorkspaceId(w.id);
                        navigate(`/w/${w.id}/overview`);
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Rocket className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="truncate">{w.name}</span>
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {w.stage}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}

              {filteredNavItems.length === 0 &&
                filteredTasks.length === 0 &&
                filteredWorkspaces.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">Нічого не знайдено.</p>
                )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новий стартап</DialogTitle>
            <DialogDescription>Ви автоматично отримаєте роль Founder.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Назва проєкту</Label>
              <Input
                placeholder="Наприклад, NovaAI"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Слоган (Tagline)</Label>
              <Input
                placeholder="Короткий опис цінності продукту"
                value={newTagline}
                onChange={(e) => setNewTagline(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Стадія розвитку</Label>
              <Select value={newStage} onValueChange={(v) => setNewStage(v as WorkspaceStage)}>
                <SelectTrigger className="w-full">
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Скасувати</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!newName.trim() || createMutation.isPending}>
              Створити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Приєднатися до команди</DialogTitle>
            <DialogDescription>Введіть 8-значний інвайт-код, отриманий від Founder.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              placeholder="XXXXXXXX"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              maxLength={16}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setJoinOpen(false)}>Скасувати</Button>
            <Button onClick={() => joinMutation.mutate()} disabled={!inviteCode.trim() || joinMutation.isPending}>
              Приєднатися
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}