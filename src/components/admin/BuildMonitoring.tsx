import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Search, RefreshCw, Hammer, Clock, CheckCircle, XCircle,
  RotateCcw, FileText, Download, Radio
} from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Build {
  id: string;
  app_name: string;
  website_url?: string;
  package_name?: string;
  status: string;
  progress?: number;
  download_url?: string | null;
  error_message?: string | null;
  config?: any;
  created_at: string;
  updated_at?: string;
  user_id: string;
}

interface BuildMonitoringProps {
  builds: Build[];
  activeBuilds: number;
  onRefresh: () => void;
  loading?: boolean;
}

const PAGE_SIZE = 10;

export const BuildMonitoring = ({ builds, activeBuilds, onRefresh, loading }: BuildMonitoringProps) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [livePolling, setLivePolling] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [selectedBuild, setSelectedBuild] = useState<Build | null>(null);

  useEffect(() => {
    if (!livePolling) return;
    const interval = setInterval(() => {
      onRefresh();
    }, 10000);
    return () => clearInterval(interval);
  }, [livePolling, onRefresh]);

  const handleRetryBuild = async (build: Build) => {
    setRetryingId(build.id);
    try {
      await supabase
        .from("app_builds")
        .update({
          status: "pending",
          progress: 5,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", build.id);

      const { error } = await supabase.functions.invoke("cloud-build", {
        body: {
          buildId: build.id,
          websiteUrl: build.website_url,
          appName: build.app_name,
          packageName: build.package_name,
          config: build.config || {},
        },
      });

      if (error) throw error;
      toast.success(`"${build.app_name}" derlemesi yeniden tetiklendi`);
      onRefresh();
    } catch (err: any) {
      toast.error("Yeniden tetiklenemedi: " + (err.message || "Hata"));
    } finally {
      setRetryingId(null);
    }
  };

  const filteredBuilds = builds.filter((b) => {
    const matchesSearch =
      b.app_name?.toLowerCase().includes(search.toLowerCase()) ||
      (b.website_url?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      (b.package_name?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredBuilds.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBuilds = filteredBuilds.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSearch = (value: string) => { setSearch(value); setPage(1); };
  const handleStatusFilter = (value: string) => { setStatusFilter(value); setPage(1); };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "complete": return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case "failed": return <XCircle className="w-4 h-4 text-destructive" />;
      case "building": return <Hammer className="w-4 h-4 text-primary animate-pulse" />;
      default: return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete": return "bg-emerald-500/15 text-emerald-600";
      case "failed": return "bg-destructive/15 text-destructive";
      case "building": return "bg-primary/15 text-primary";
      default: return "bg-amber-500/15 text-amber-600";
    }
  };

  const statusCounts = builds.reduce((acc, b) => { acc[b.status] = (acc[b.status] || 0) + 1; return acc; }, {} as Record<string, number>);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Canlı Derleme & Kuyruk Monitörü</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Tüm derlemeleri canlı izleyin, hata loglarını inceleyin ve yeniden tetikleyin</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={livePolling ? "default" : "outline"}
            size="sm"
            onClick={() => setLivePolling(!livePolling)}
          >
            <Radio className={`w-4 h-4 mr-2 ${livePolling ? "animate-pulse" : ""}`} />
            {livePolling ? "Canlı İzleme Açık" : "Canlı İzleme Kapalı"}
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="w-4 h-4 mr-2" />Yenile
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Aktif Kuyruk", value: activeBuilds, color: "text-primary" },
          { label: "Tamamlanan", value: statusCounts["complete"] || 0, color: "text-emerald-600" },
          { label: "Hatalı (Failed)", value: statusCounts["failed"] || 0, color: "text-destructive" },
          { label: "Bekleyen (Pending)", value: statusCounts["pending"] || 0, color: "text-amber-600" },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle></CardHeader>
            <CardContent>{loading ? <Skeleton className="h-8 w-12" /> : <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>}</CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Uygulama, paket adı veya URL ara..." value={search} onChange={(e) => handleSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={handleStatusFilter}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Durum" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm Durumlar</SelectItem>
                <SelectItem value="pending">Pending (Bekliyor)</SelectItem>
                <SelectItem value="building">Building (Derleniyor)</SelectItem>
                <SelectItem value="complete">Complete (Tamamlandı)</SelectItem>
                <SelectItem value="failed">Failed (Hatalı)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Uygulama</TableHead>
                <TableHead>Web Sitesi</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>İlerleme</TableHead>
                <TableHead>Başlangıç</TableHead>
                <TableHead className="text-right">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-2 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-7 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : filteredBuilds.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Derleme kaydı bulunamadı</TableCell></TableRow>
              ) : (
                paginatedBuilds.map((build) => (
                  <TableRow key={build.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{build.app_name}</p>
                        {build.package_name && <p className="text-xs text-muted-foreground">{build.package_name}</p>}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[180px] truncate">{build.website_url}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(build.status)}
                        <Badge className={getStatusColor(build.status)}>{build.status}</Badge>
                      </div>
                    </TableCell>
                    <TableCell><div className="flex items-center gap-2"><Progress value={build.progress ?? 0} className="w-16 h-2" /><span className="text-xs text-muted-foreground">{build.progress ?? 0}%</span></div></TableCell><TableCell className="text-xs text-muted-foreground">{format(new Date(build.created_at), "dd.MM HH:mm")}</TableCell><TableCell className="text-right"><div className="flex items-center justify-end gap-1.5"><Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setSelectedBuild(build)}><FileText className="w-3.5 h-3.5" /></Button>{build.download_url && (<Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-emerald-600" onClick={() => window.open(build.download_url!, "_blank")}><Download className="w-3.5 h-3.5" /></Button>)}<Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={retryingId === build.id} onClick={() => handleRetryBuild(build)}><RotateCcw className={"w-3.5 h-3.5 mr-1 " + (retryingId === build.id ? "animate-spin" : "")} />Tekrarla</Button></div></TableCell></TableRow>)))}</TableBody></Table><PaginationControls currentPage={safePage} totalPages={totalPages} totalItems={filteredBuilds.length} pageSize={PAGE_SIZE} onPageChange={setPage} /></CardContent></Card><Dialog open={!!selectedBuild} onOpenChange={(open) => !open && setSelectedBuild(null)}><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>{selectedBuild?.app_name} — Derleme Detaylari</DialogTitle><DialogDescription>Build ID: {selectedBuild?.id}</DialogDescription></DialogHeader>{selectedBuild && (<div className="space-y-4 text-sm">{selectedBuild.error_message && (<div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive"><p className="font-semibold mb-1">Hata Mesaji:</p><pre className="whitespace-pre-wrap text-xs font-mono">{selectedBuild.error_message}</pre></div>)}<div><p className="font-semibold text-foreground mb-1">Konfigurasyon:</p><pre className="p-3 rounded-lg bg-muted text-xs font-mono max-h-64 overflow-auto">{JSON.stringify(selectedBuild.config || {}, null, 2)}</pre></div></div>)}</DialogContent></Dialog></div>);};