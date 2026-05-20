import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Users,
  Mail,
  Phone,
  LayoutGrid,
  List,
  UserCheck,
  X,
  ChevronRight,
  Activity,
  Download,
  Upload
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { FormGroup } from "../../components/layout/FormGroup";
import { useToast } from "../../components/ui/toast-tsx";
import type { Teacher } from "@hify/shared";

// ─── Deterministic Color Logic ───────────────────────────────────────────────
import { useTranslation } from "l_i18n";

// ─── Deterministic Color Logic ───────────────────────────────────────────────
const getTeacherTheme = (name: string) => {
  const hues = [345, 200, 160, 45, 280, 25, 120, 220]; // Crimson, Blue, Emerald, Amber, Purple, Orange, Green, Indigo
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = hues[hash % hues.length];
  return {
    color: `oklch(65% 0.25 ${hue})`,
    theme: { L: 0.98, C: 0.01, H: hue }
  };
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ATETeachers() {
  const { t } = useTranslation("ate");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INTERNAL" | "EXTERNAL">("ALL");
  const [activeOnly, setActiveOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [createOpen, setCreateOpen] = useState(false);
  const toast = useToast();

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: api.teachers.list,
  });

  const filtered = useMemo(() => {
    return teachers.filter(t => {
      const matchesSearch =
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "EXTERNAL" && t.is_external) ||
        (typeFilter === "INTERNAL" && !t.is_external);
      const matchesActive = !activeOnly || t.is_active;
      return matchesSearch && matchesType && matchesActive;
    });
  }, [teachers, searchTerm, typeFilter, activeOnly]);

  if (isLoading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <Activity className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
        <Text weight={700} className="text-[10px] uppercase tracking-[0.3em] opacity-60">{t("actions.loadingDirectory")}</Text>
      </div>
    );
  }

  const externalCount = teachers.filter(t => t.is_external).length;
  const activeCount = teachers.filter(t => t.is_active).length;

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Cinematic Header === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("directoryTitle").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("directorySubtitle")}</span>
            </Heading>
          </div>
          
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <StatTile label={t("stats.total")} value={teachers.length} />
            <StatTile label={t("stats.external")} value={externalCount} />
            <StatTile label={t("stats.active")} value={activeCount} />
          </div>
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-hidden flex flex-col gap-8">
          
          <div className="flex items-center gap-4 py-3 sticky top-0 z-50 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5">
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
              <Input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder={t("filters.searchInstructors")} 
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
              />
              {searchTerm && <button onClick={() => setSearchTerm("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["ALL", "INTERNAL", "EXTERNAL"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setTypeFilter(f)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${typeFilter === f ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                >
                  {f === "ALL" ? t("filters.all") : f === "INTERNAL" ? t("status.internal") : t("status.external")}
                </button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <button
              onClick={() => setActiveOnly(a => !a)}
              className={`h-11 px-6 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-500 flex items-center gap-3 ${activeOnly ? "bg-[var(--color-ok)]/10 text-[var(--color-ok)] border-[var(--color-ok)]/30 shadow-[0_0_20px_rgba(34,197,94,0.2)]" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
              style={{ border: '1px solid' }}
            >
              <UserCheck size={16} className={activeOnly ? "animate-pulse" : ""} /> {t("filters.activeOnly")}
            </button>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["table", "cards"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                >
                  {mode === "table" ? <List size={22} /> : <LayoutGrid size={22} />}
                </button>
              ))}
            </div>

            <PlusRotateButton primary="var(--accent-crimson)" style={{ width: 52, height: 52, borderRadius: 20 }} onClick={() => setCreateOpen(true)} />
          </div>



          {/* Directory Content */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-20">
            {filtered.length === 0 ? (
              <div className="py-40 text-center animate-in fade-in zoom-in-95 duration-700">
                <Users size={64} className="text-black/5 mx-auto mb-6" />
                <Heading level={2} className="opacity-60 italic">{t("labels.noMatches")}</Heading>
              </div>
            ) : (
              <div className={viewMode === "table" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
                {filtered.map((t, idx) => (
                  viewMode === "table" 
                    ? <TeacherRow key={t.id} index={idx} teacher={t} onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)} />
                    : <TeacherCard key={t.id} index={idx} teacher={t} onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)} />
                ))}
              </div>
            )}
          </div>
        </div>

        {createOpen && (
          <CreateTeacherDialog
            onClose={() => setCreateOpen(false)}
            onSaved={async (data) => {
              await api.teachers.create({ ...data, id: parseInt(String(data.id), 10) } as any);
              queryClient.invalidateQueries({ queryKey: ["teachers"] });
              toast.success(t("messages.instructorCreated"), { description: t("messages.instructorCreatedDesc", { name: data.name }) });
              setCreateOpen(false);
            }}
          />
        )}
      </Stack>
    </PageWrapper>
  );
}

// ─── Creation Dialog ──────────────────────────────────────────────────────────

const CreateTeacherDialog: React.FC<{
  onClose: () => void;
  onSaved: (data: Partial<Teacher>) => Promise<void>;
}> = ({ onClose, onSaved }) => {
  const { t } = useTranslation("ate");
  const [form, setForm] = useState<Partial<Teacher>>({
    id: undefined, name: "", email: "", phone: "", is_external: false, is_active: true
  });
  const [saving, setSaving] = useState(false);

  const isValid = !!form.name?.trim() && !isNaN(parseInt(String(form.id || ""), 10));

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card 
        width="100%" 
        height="auto" 
        theme="white"
        interactive={false}
        config={{ radius: 40 }}
        className="relative max-w-[640px] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        <div className="flex items-center justify-between p-10 border-b border-[var(--border)] bg-black/[0.01]">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-3xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-xl shadow-[var(--accent-crimson)]/20">
              <Users size={32} strokeWidth={1.5} />
            </div>
            <Heading level={2} className="text-3xl tracking-tight">{t("actions.registerInstructor")}</Heading>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-12 h-12">
            <X size={20} className="opacity-55" />
          </Button>
        </div>

        <div className="p-12">
          <Stack gap={40}>
            <div className="grid grid-cols-[140px_1fr] gap-8">
              <FormGroup label={t("labels.id") || "ID"}>
                <Input 
                  autoFocus
                  value={form.id || ""} 
                  onChange={e => setForm({...form, id: e.target.value as any})} 
                  placeholder="0000"
                  className="h-20 text-2xl font-black text-center tracking-widest rounded-3xl bg-black/[0.02] border-transparent focus:bg-white transition-all duration-500"
                />
              </FormGroup>
              <FormGroup label={t("labels.instructorName")}>
                <Input 
                  value={form.name} 
                  onChange={e => setForm({...form, name: e.target.value})} 
                  placeholder={t("labels.namePlaceholder")}
                  className="text-3xl font-serif h-20 rounded-3xl bg-black/[0.02] border-transparent focus:bg-white shadow-inner focus:shadow-2xl transition-all duration-500 px-8"
                />
              </FormGroup>
            </div>

            <div className="grid grid-cols-2 gap-10">
              <FormGroup label={t("labels.email")}>
                <Input 
                  value={form.email} 
                  onChange={e => setForm({...form, email: e.target.value})} 
                  placeholder="example@airalgerie.dz"
                  className="h-14 font-bold"
                />
              </FormGroup>
              <FormGroup label={t("labels.phone")}>
                <Input 
                  value={form.phone} 
                  onChange={e => setForm({...form, phone: e.target.value})} 
                  placeholder="+213 ..."
                  className="h-14 font-bold"
                />
              </FormGroup>
            </div>

            <div className="flex items-center justify-between p-6 rounded-3xl bg-black/[0.02] border border-[var(--border)]">
              <Stack gap={4}>
                <Text variant="small" weight={800} className="uppercase tracking-widest">{t("status.externalPartner")}</Text>
                <Text variant="muted" size="xs">{t("labels.externalPartnerDesc") || "Check if this instructor is from an external partner"}</Text>
              </Stack>
              <button 
                onClick={() => setForm({...form, is_external: !form.is_external})}
                className={`w-14 h-8 rounded-full p-1.5 transition-all duration-500 flex items-center ${form.is_external ? 'bg-[var(--accent-crimson)]' : 'bg-black/10'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-500 ${form.is_external ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex gap-6 mt-6 pt-10 border-t border-[var(--border)]">
              <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={onClose}>{t("actions.discard")}</Button>
              <Button 
                variant="primary" 
                className="flex-[2.5] h-14 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest" 
                onClick={async () => { setSaving(true); await onSaved(form); }} 
                disabled={saving || !isValid} 
                isLoading={saving}
              >
                {t("actions.saveInstructor")}
              </Button>
            </div>
          </Stack>
        </div>
      </Card>
    </div>
  );
};

// ─── Internal Components ───────────────────────────────────────────────────────

function StatTile({ label, value, color = "text-[var(--text-main)]" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center px-6">
      <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
      <div className={`font-serif text-5xl leading-none tracking-tighter ${color}`}>{value}</div>
    </div>
  );
}

interface TeacherProps { index: number; teacher: any; onClick: () => void; }

const TeacherRow: React.FC<TeacherProps> = ({ index, teacher: t, onClick }) => {
  const { t: trans } = useTranslation("ate");
  const { color, theme } = getTeacherTheme(t.name);
  return (
    <Row height={100} onClick={onClick}>
      <div className="flex items-center gap-8 px-10 h-full">
        <div className="w-12 h-12 rounded-[20px] shrink-0 bg-white shadow-xl flex items-center justify-center text-lg font-bold" style={{ color }}>
          {t.name.charAt(0)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Text weight={700} className="text-[10px] opacity-55 tracking-widest uppercase font-mono">ID-{t.id}</Text>
            <Badge variant="outline" className={`w-auto px-3 text-[7px] uppercase font-black py-0 border-current`} style={{ color }}>
              {t.is_external ? trans("status.externalPartner") : trans("status.internalStaff")}
            </Badge>
          </div>
          <Heading level={3} className="truncate">{t.name}</Heading>
        </div>

        <div className="flex gap-16 items-center shrink-0">
          <div className="flex items-center gap-3">
            <Mail size={16} className="opacity-40" />
            <Text weight={700} className="text-sm opacity-60 truncate max-w-[200px]">{t.email || "—"}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={16} className="opacity-40" />
            <Text weight={700} className="text-sm opacity-60 font-mono">{t.phone || "—"}</Text>
          </div>
          <div className="min-w-[80px] text-right">
             <Text weight={700} className={`text-[10px] uppercase tracking-widest ${t.is_active ? "text-[var(--color-ok)]" : "opacity-55"}`}>
               {t.is_active ? trans("stats.active") : trans("stats.inactive")}
             </Text>
          </div>
        </div>

        <ChevronRight size={18} className="opacity-40 ml-4" />
      </div>
    </Row>
  );
};

const TeacherCard: React.FC<TeacherProps> = ({ index, teacher: t, onClick }) => {
  const { t: trans } = useTranslation("ate");
  const { color, theme } = getTeacherTheme(t.name);
  return (
    <Card width="100%" height={260} onClick={onClick}>
      <div className="flex flex-col h-full p-8">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-12 h-12 rounded-2xl shrink-0 bg-white shadow-lg flex items-center justify-center text-xl font-bold" style={{ color }}>
            {t.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Text weight={700} className="text-[10px] opacity-55 tracking-widest uppercase font-mono">ID-{t.id}</Text>
              <div className={`w-1.5 h-1.5 rounded-full ${t.is_active ? "bg-[var(--color-ok)]" : "bg-black/20"}`} />
            </div>
            <Heading level={4} className="line-clamp-2 leading-tight">{t.name}</Heading>
          </div>
        </div>

        <Stack gap={12} className="mb-6 border-t border-black/[0.04] pt-6">
          <div className="flex items-center gap-3">
            <Mail size={14} className="opacity-40" />
            <Text weight={700} className="text-xs opacity-60 truncate">{t.email || trans("labels.contactInfoNone")}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={14} className="opacity-40" />
            <Text weight={700} className="text-xs opacity-60 font-mono">{t.phone || trans("labels.contactInfoNone")}</Text>
          </div>
        </Stack>

        <div className="mt-auto flex justify-between items-center">
           <Badge variant="outline" className="w-auto px-3 text-[8px] uppercase font-black py-1 border-current" style={{ color }}>
              {t.is_external ? trans("status.external") : trans("status.internal")}
           </Badge>
           <ChevronRight size={16} className="opacity-40" />
        </div>
      </div>
    </Card>
  );
};
