import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search, RefreshCw, Shield, ShieldCheck, User as UserIcon,
  Coins, Plus, Minus, KeyRound, Ban, CheckCircle2, LogIn,
  Smartphone, Hammer, CreditCard, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface User {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  subscription_tier?: string | null;
  total_credits?: number;
  projects_count?: number;
}

interface UserManagementProps {
  users: User[];
  onRefresh: () => void;
  loading?: boolean;
  isDemo?: boolean;
}

type AppRole = "admin" | "moderator" | "user";

const PAGE_SIZE = 10;

const roleConfig: Record<AppRole, { label: string; icon: React.ElementType; color: string }> = {
  admin: { label: "Admin", icon: ShieldCheck, color: "bg-destructive/15 text-destructive" },
  moderator: { label: "Moderator", icon: Shield, color: "bg-primary/15 text-primary" },
  user: { label: "User", icon: UserIcon, color: "bg-muted text-muted-foreground" },
};

export const UserManagement = ({ users, onRefresh, loading = false, isDemo = false }: UserManagementProps) => {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [userRoles, setUserRoles] = useState<Record<string, AppRole>>({});
  const [updatingRole, setUpdatingRole] = useState<string | null>(null); const [directUsers, setDirectUsers] = useState<User[]>([]); const loadDirectUsers = async () => { const [pRes, cRes, sRes] = await Promise.all([ supabase.from("profiles").select("*").order("created_at", { ascending: false }), supabase.from("user_credits").select("user_id, monthly_credits, bonus_credits"), supabase.from("user_subscriptions").select("user_id, status, subscription_plans(tier)") ]); if (pRes.data) { const credMap: Record<string, number> = {}; (cRes.data || []).forEach((c: any) => { credMap[c.user_id] = (c.monthly_credits || 0) + (c.bonus_credits || 0); }); const planMap: Record<string, string> = {}; (sRes.data || []).forEach((sub: any) => { planMap[sub.user_id] = sub.subscription_plans?.tier || "free"; }); setDirectUsers(pRes.data.map((u: any) => ({ ...u, total_credits: credMap[u.id] ?? 0, subscription_tier: planMap[u.id] || "free" }))); } }; useEffect(() => { loadDirectUsers(); }, [users]);

  // Drawer / Detail State
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [creditDelta, setCreditDelta] = useState<number>(10);
  const [actionLoading, setActionLoading] = useState(false);
  const [userProjects, setUserProjects] = useState<any[]>([]);
  const [userBuilds, setUserBuilds] = useState<any[]>([]);
  const [userPayments, setUserPayments] = useState<any[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    const fetchRoles = async () => {
      const { data, error } = await supabase.from("user_roles").select("user_id, role");
      if (!error && data) {
        const map: Record<string, AppRole> = {};
        data.forEach((r) => { map[r.user_id] = r.role as AppRole; });
        setUserRoles(map);
      }
    };
    fetchRoles();
  }, [users]);

  const openUserDrawer = async (user: User) => {
    setSelectedUser(user);
    setDetailsLoading(true);
    try {
      const [projRes, buildRes, payRes] = await Promise.all([
        supabase.from("app_projects").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("app_builds").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("payment_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setUserProjects(projRes.data || []);
      setUserBuilds(buildRes.data || []);
      setUserPayments(payRes.data || []);
    } catch {
      toast.error("Kullanıcı detayları yüklenemedi");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: AppRole) => {
    setUpdatingRole(userId);
    try {
      const currentRole = userRoles[userId];
      if (currentRole) {
        const { error } = await supabase.from("user_roles").update({ role: newRole }).eq("user_id", userId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: newRole });
        if (error) throw error;
      }
      setUserRoles((prev) => ({ ...prev, [userId]: newRole }));
      toast.success(`Rol güncellendi: ${roleConfig[newRole].label}`);
    } catch (err: any) {
      toast.error("Rol güncellenemedi: " + (err.message || "Hata"));
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleAdjustCredits = async (amount: number) => {
    if (!selectedUser || isDemo) return;
    setActionLoading(true);
    try {
      const { data: existing } = await supabase
        .from("user_credits")
        .select("*")
        .eq("user_id", selectedUser.id)
        .maybeSingle();

      const currentBonus = existing?.bonus_credits || 0;
      const newBonus = Math.max(0, currentBonus + amount);

      if (existing) {
        const { error } = await supabase
          .from("user_credits")
          .update({ bonus_credits: newBonus, updated_at: new Date().toISOString() })
          .eq("user_id", selectedUser.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_credits")
          .insert({ user_id: selectedUser.id, monthly_credits: 0, bonus_credits: newBonus });
        if (error) throw error;
      }

      await supabase.from("credit_usage_history").insert({
        user_id: selectedUser.id,
        amount,
        action_type: amount >= 0 ? "admin_grant" : "admin_deduct",
        description: `Admin tarafından ${amount >= 0 ? "+" : ""}${amount} kredi işlemi`,
      });

      const updatedTotal = Math.max(0, (selectedUser.total_credits || 0) + amount);
      setSelectedUser({ ...selectedUser, total_credits: updatedTotal });
      toast.success(`${amount >= 0 ? "+" : ""}${amount} kredi güncellendi`);
      onRefresh(); loadDirectUsers();
    } catch (err: any) {
      toast.error("Kredi güncellenemedi: " + (err.message || "Hata"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleChangePlan = async (tier: string) => {
    if (!selectedUser || isDemo) return;
    setActionLoading(true);
    try {
      const { data: plan } = await supabase
        .from("subscription_plans")
        .select("id, monthly_credits")
        .eq("tier", tier as any)
        .maybeSingle();

      const { data: existingSub } = await supabase
        .from("user_subscriptions")
        .select("id")
        .eq("user_id", selectedUser.id)
        .maybeSingle();

      if (plan) {
        if (existingSub) {
          await supabase
            .from("user_subscriptions")
            .update({ plan_id: plan.id, status: "active", updated_at: new Date().toISOString() })
            .eq("user_id", selectedUser.id);
        } else {
          await supabase.from("user_subscriptions").insert({
            user_id: selectedUser.id,
            plan_id: plan.id,
            status: "active",
            billing_cycle: "monthly",
          });
        }
      }

      setSelectedUser({ ...selectedUser, subscription_tier: tier });
      toast.success(`Abonelik planı "${tier.toUpperCase()}" olarak güncellendi`);
      onRefresh(); loadDirectUsers();
    } catch (err: any) {
      toast.error("Plan değiştirilemedi: " + (err.message || "Hata"));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!selectedUser?.email || isDemo) return;
    setActionLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(selectedUser.email, {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) throw error;
      toast.success(`${selectedUser.email} adresine şifre sıfırlama bağlantısı gönderildi`);
    } catch (err: any) {
      toast.error("Şifre sıfırlama gönderilemedi: " + (err.message || "Hata"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleImpersonate = async () => {
    if (!selectedUser?.email || isDemo) return;
    setActionLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-impersonate", {
        body: { targetUserId: selectedUser.id, targetEmail: selectedUser.email },
      });
      if (error || !data?.action_link) {
        throw new Error(data?.error || error?.message || "Impersonate fonksiyonu henüz dağıtılmadı");
      }
      window.open(data.action_link, "_blank");
      toast.success(`${selectedUser.email} adına yeni sekmede oturum açılıyor...`);
    } catch (err: any) {
      toast.error(err.message || "Kullanıcı adına giriş yapılamadı");
    } finally {
      setActionLoading(false);
    }
  };

  const sourceUsers = users.length > 0 ? users : directUsers;
  const filteredUsers = sourceUsers.filter((user) => {
    const matchesSearch =
      user.email?.toLowerCase().includes(search.toLowerCase()) ||
      user.display_name?.toLowerCase().includes(search.toLowerCase());
    const tier = (user.subscription_tier || "free").toLowerCase();
    const matchesPlan = planFilter === "all" || tier === planFilter;
    return matchesSearch && matchesPlan;
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const getTierColor = (tier: string | null) => {
    switch (tier) {
      case "enterprise": return "bg-purple-500/15 text-purple-500";
      case "pro": return "bg-primary/15 text-primary";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (<div className="space-y-4 sm:space-y-6"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h1 className="text-2xl sm:text-3xl font-bold text-foreground">Kullanici Yonetimi</h1><p className="text-sm sm:text-base text-muted-foreground">Kredi ekleyin, plan degistirin, uygulamalari inceleyin veya kullanici adina giris yapin</p></div><Button variant="outline" size="sm" onClick={onRefresh}><RefreshCw className="w-4 h-4 mr-2" />Yenile</Button></div><Card><CardHeader className="pb-3"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1"><div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="E-posta veya isim ara..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" /></div><Select value={planFilter} onValueChange={(v) => { setPlanFilter(v); setPage(1); }}><SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Plan" /></SelectTrigger><SelectContent><SelectItem value="all">Tum Planlar</SelectItem><SelectItem value="free">Free</SelectItem><SelectItem value="pro">Pro</SelectItem><SelectItem value="enterprise">Enterprise</SelectItem></SelectContent></Select></div><Badge variant="secondary" className="w-fit">{loading ? "..." : filteredUsers.length + " kullanici"}</Badge></div></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Kullanici</TableHead><TableHead>Rol</TableHead><TableHead>Plan</TableHead><TableHead>Kredi</TableHead><TableHead>Kayit</TableHead><TableHead className="text-right">Islem</TableHead></TableRow></TableHeader><TableBody>{loading ? Array.from({ length: 5 }).map((_, i) => (<TableRow key={i}><TableCell><Skeleton className="h-8 w-40" /></TableCell><TableCell><Skeleton className="h-6 w-24" /></TableCell><TableCell><Skeleton className="h-6 w-16" /></TableCell><TableCell><Skeleton className="h-5 w-10" /></TableCell><TableCell><Skeleton className="h-5 w-24" /></TableCell><TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell></TableRow>)) : paginatedUsers.map((user) => { const role = userRoles[user.id] || "user"; const config = roleConfig[role]; const RoleIcon = config.icon; return (<TableRow key={user.id} className="cursor-pointer hover:bg-muted/40" onClick={() => openUserDrawer(user)}><TableCell><div className="flex items-center gap-3"><Avatar className="w-8 h-8"><AvatarImage src={user.avatar_url || undefined} /><AvatarFallback>{(user.display_name || user.email || "U")[0].toUpperCase()}</AvatarFallback></Avatar><div><p className="font-medium text-foreground">{user.display_name || "Isimsiz"}</p><p className="text-xs text-muted-foreground">{user.email}</p></div></div></TableCell><TableCell onClick={(e) => e.stopPropagation()}><Select value={role} onValueChange={(val) => handleRoleChange(user.id, val as AppRole)} disabled={updatingRole === user.id || isDemo}><SelectTrigger className="w-[125px] h-8 text-xs"><div className="flex items-center gap-1.5"><RoleIcon className="w-3.5 h-3.5" /><SelectValue /></div></SelectTrigger><SelectContent><SelectItem value="user">User</SelectItem><SelectItem value="moderator">Moderator</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select></TableCell><TableCell><Badge className={getTierColor(user.subscription_tier ?? null)}>{user.subscription_tier || "free"}</Badge></TableCell><TableCell className="font-semibold">{user.total_credits ?? 0}</TableCell><TableCell className="text-muted-foreground text-xs">{format(new Date(user.created_at), "dd MMM yyyy")}</TableCell><TableCell className="text-right" onClick={(e) => e.stopPropagation()}><Button variant="ghost" size="sm" onClick={() => openUserDrawer(user)}><Eye className="w-4 h-4 mr-1" /> Yonet</Button></TableCell></TableRow>); })}</TableBody></Table><PaginationControls currentPage={safePage} totalPages={totalPages} totalItems={filteredUsers.length} pageSize={PAGE_SIZE} onPageChange={setPage} /></CardContent></Card><Sheet open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}><SheetContent className="w-full sm:max-w-xl overflow-y-auto">{selectedUser && (<div className="space-y-6"><SheetHeader><div className="flex items-center gap-3"><Avatar className="w-12 h-12"><AvatarImage src={selectedUser.avatar_url || undefined} /><AvatarFallback>{(selectedUser.display_name || selectedUser.email || "U")[0].toUpperCase()}</AvatarFallback></Avatar><div><SheetTitle>{selectedUser.display_name || "Isimsiz Kullanici"}</SheetTitle><SheetDescription>{selectedUser.email}</SheetDescription></div></div></SheetHeader><div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-muted/40 border"><div className="space-y-2"><p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><Coins className="w-3.5 h-3.5 text-primary" /> Kredi: <span className="text-foreground font-bold">{selectedUser.total_credits ?? 0}</span></p><div className="flex items-center gap-1.5"><Input type="number" value={creditDelta} onChange={(e) => setCreditDelta(Number(e.target.value) || 0)} className="h-8 w-20 text-xs" /><Button size="sm" className="h-8 px-2.5 text-xs" disabled={actionLoading} onClick={() => handleAdjustCredits(Math.abs(creditDelta))}><Plus className="w-3.5 h-3.5 mr-1" /> Ekle</Button><Button size="sm" variant="outline" className="h-8 px-2.5 text-xs" disabled={actionLoading} onClick={() => handleAdjustCredits(-Math.abs(creditDelta))}><Minus className="w-3.5 h-3.5 mr-1" /> Dus</Button></div></div><div className="space-y-2"><p className="text-xs font-semibold text-muted-foreground">Abonelik Plani</p><Select value={(selectedUser.subscription_tier || "free").toLowerCase()} onValueChange={handleChangePlan} disabled={actionLoading}><SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="free">Free</SelectItem><SelectItem value="pro">Pro</SelectItem><SelectItem value="enterprise">Enterprise</SelectItem></SelectContent></Select></div><div className="sm:col-span-2 flex flex-wrap gap-2 pt-2 border-t"><Button size="sm" variant="default" className="text-xs" disabled={actionLoading} onClick={handleImpersonate}><LogIn className="w-3.5 h-3.5 mr-1.5" /> Kullanici Adina Giris Yap</Button><Button size="sm" variant="outline" className="text-xs" disabled={actionLoading} onClick={handlePasswordReset}><KeyRound className="w-3.5 h-3.5 mr-1.5" /> Sifre Sifirlama Gonder</Button></div></div><Tabs defaultValue="projects"><TabsList className="grid w-full grid-cols-3"><TabsTrigger value="projects" className="text-xs">Uygulamalar ({userProjects.length})</TabsTrigger><TabsTrigger value="builds" className="text-xs">Derlemeler ({userBuilds.length})</TabsTrigger><TabsTrigger value="payments" className="text-xs">Odemeler ({userPayments.length})</TabsTrigger></TabsList><TabsContent value="projects" className="space-y-2 mt-3">{detailsLoading ? <Skeleton className="h-20 w-full" /> : userProjects.length === 0 ? <p className="text-xs text-muted-foreground py-4 text-center">Proje yok.</p> : userProjects.map((p) => (<div key={p.id} className="p-3 rounded-lg border text-xs flex items-center justify-between"><div><p className="font-semibold">{p.app_name}</p><p className="text-muted-foreground">{p.website_url}</p></div><Badge variant="outline">{p.build_status || "draft"}</Badge></div>))}</TabsContent><TabsContent value="builds" className="space-y-2 mt-3">{detailsLoading ? <Skeleton className="h-20 w-full" /> : userBuilds.length === 0 ? <p className="text-xs text-muted-foreground py-4 text-center">Derleme yok.</p> : userBuilds.map((b) => (<div key={b.id} className="p-3 rounded-lg border text-xs space-y-1"><div className="flex items-center justify-between"><span className="font-semibold">{b.app_name}</span><Badge variant={b.status === "complete" ? "default" : b.status === "failed" ? "destructive" : "secondary"}>{b.status}</Badge></div><p className="text-muted-foreground">{b.package_name}</p></div>))}</TabsContent><TabsContent value="payments" className="space-y-2 mt-3">{detailsLoading ? <Skeleton className="h-20 w-full" /> : userPayments.length === 0 ? <p className="text-xs text-muted-foreground py-4 text-center">Odeme yok.</p> : userPayments.map((pay) => (<div key={pay.id} className="p-3 rounded-lg border text-xs flex items-center justify-between"><div><p className="font-semibold">{pay.amount} {pay.currency}</p><p className="text-muted-foreground">{pay.transaction_type}</p></div><Badge>{pay.status}</Badge></div>))}</TabsContent></Tabs></div>)}</SheetContent></Sheet></div>);};