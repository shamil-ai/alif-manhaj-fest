import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFestival,
  deleteFestival,
  getAdminFestivals,
  updateFestival,
  updateTenant,
} from "@/lib/api/adminApi";
import { getTenant } from "@/lib/api/publicApi";
import {
  ActionButton,
  FeedbackBanner,
  FieldInput,
  SectionCard,
} from "./AdminPrimitives";

const FEATURE_FLAGS: Array<{ key: string; label: string; desc: string }> = [
  { key: "results", label: "Public Results", desc: "Published results & poster exporter" },
  { key: "leaderboard", label: "Live Standings", desc: "Team standings & category toppers" },
  { key: "schedule", label: "Schedule", desc: "Public stage timetable" },
  { key: "programs", label: "Programs Catalog", desc: "Stage & off-stage competition items" },
  { key: "gallery", label: "Media Gallery", desc: "Public event photos & lightbox" },
  { key: "downloads", label: "Downloads Hub", desc: "Brochures, rules & CSV/print exports" },
  { key: "candidate_search", label: "Find Me Search", desc: "Public chest # & participant lookup" },
  { key: "public_page", label: "Public Portal", desc: "Expose public landing & pages" },
  { key: "candidate_portal", label: "Candidate Portal", desc: "Participant self-portal" },
  { key: "team_portal", label: "Team Portal", desc: "Team leader registration portal" },
  { key: "ai_assistant", label: "AI Assistant", desc: "Enable AI helper tools" },
];

export function FestivalSection() {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: tenant } = useQuery({
    queryKey: ["public-tenant"],
    queryFn: getTenant,
  });
  const { data: festivals = [] } = useQuery({
    queryKey: ["admin-festivals"],
    queryFn: getAdminFestivals,
  });

  const [tenantName, setTenantName] = useState("");
  const [tenantDomain, setTenantDomain] = useState("");
  const [modulesJson, setModulesJson] = useState<Record<string, boolean>>({});
  const [primaryColor, setPrimaryColor] = useState("#10B981");
  const [secondaryColor, setSecondaryColor] = useState("#22D3EE");
  const [accentColor, setAccentColor] = useState("#059669");

  useEffect(() => {
    if (tenant) {
      setTenantName(tenant.name);
      setTenantDomain(tenant.domain ?? "");
      setModulesJson(tenant.modules_json ?? {});
      setPrimaryColor(
        tenant.branding_json?.primaryColor ??
          tenant.branding_json?.primary ??
          "#10B981"
      );
      setSecondaryColor(tenant.branding_json?.secondary ?? "#22D3EE");
      setAccentColor(
        tenant.branding_json?.accentColor ??
          tenant.branding_json?.accent ??
          "#059669"
      );
    }
  }, [tenant]);

  const [festName, setFestName] = useState("");
  const [festYear, setFestYear] = useState("2k26");
  const [festTagline, setFestTagline] = useState("");
  const [festVenue, setFestVenue] = useState("");
  const [startAt, setStartAt] = useState("2026-12-20T09:00:00+05:30");
  const [endAt, setEndAt] = useState("2026-12-22T21:00:00+05:30");
  const [editingFestId, setEditingFestId] = useState<string | null>(null);

  const saveTenantMut = useMutation({
    mutationFn: () =>
      updateTenant({
        name: tenantName.trim(),
        domain: tenantDomain.trim() || null,
        modules_json: modulesJson,
        branding_json: {
          primary: primaryColor.trim() || "#10B981",
          primaryColor: primaryColor.trim() || "#10B981",
          secondary: secondaryColor.trim() || "#22D3EE",
          accent: accentColor.trim() || "#059669",
          accentColor: accentColor.trim() || "#059669",
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-tenant"] });
      queryClient.invalidateQueries({ queryKey: ["public-snapshot"] });
      setMsg({ ok: "Institution, feature flags & brand colors updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const saveFestMut = useMutation({
    mutationFn: async () => {
      if (!festName.trim()) throw new Error("Festival name is required.");
      if (editingFestId) {
        return updateFestival(editingFestId, {
          name: festName.trim(),
          name_ml: null,
          year: festYear.trim() || "2k26",
          tagline: festTagline.trim() || null,
          venue_address: festVenue.trim() || null,
          start_at: startAt,
          end_at: endAt,
        });
      }
      return createFestival({
        name: festName.trim(),
        name_ml: null,
        year: festYear.trim() || "2k26",
        tagline: festTagline.trim() || null,
        tagline_ml: null,
        start_at: startAt,
        end_at: endAt,
        venue_address: festVenue.trim() || null,
        contact_json: {},
        is_active: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-festivals"] });
      queryClient.invalidateQueries({ queryKey: ["public-festival"] });
      setEditingFestId(null);
      setFestName("");
      setFestTagline("");
      setFestVenue("");
      setMsg({ ok: "Festival saved." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const toggleActiveMut = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateFestival(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-festivals"] });
      queryClient.invalidateQueries({ queryKey: ["public-festival"] });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const deleteFestMut = useMutation({
    mutationFn: deleteFestival,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-festivals"] });
      setMsg({ ok: "Festival removed." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      <SectionCard
        title="Institution, Modules & Branding"
        subtitle="Edit institution details, toggle tenant feature flags (modules_json) & brand colors (branding_json)"
      >
        <View className="gap-5">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Institution Name"
              value={tenantName}
              onChangeText={setTenantName}
              placeholder="Al Manhajul Hidaya Da'wa Campus"
            />
            <FieldInput
              label="Domain URL"
              value={tenantDomain}
              onChangeText={setTenantDomain}
              placeholder="https://alif2k26.example"
            />
          </View>

          {/* Feature Flags (modules_json) */}
          <View className="gap-2">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
              Tenant Feature Flags (modules_json)
            </Text>
            <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {FEATURE_FLAGS.map((flag) => {
                const enabled = modulesJson[flag.key] !== false;
                return (
                  <Pressable
                    key={flag.key}
                    onPress={() =>
                      setModulesJson((prev) => ({
                        ...prev,
                        [flag.key]: prev[flag.key] === false,
                      }))
                    }
                    className={`flex-row items-center justify-between rounded-2xl border px-3.5 py-3 ${
                      enabled
                        ? "border-[#00A878]/45 bg-[#00A878]/12"
                        : "border-slate-200/80 bg-[#F8FAFC]"
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-xs font-extrabold text-[#0F172A]">
                        {flag.label}
                      </Text>
                      <Text className="text-[10px] text-[#64748B]">
                        {flag.desc}
                      </Text>
                    </View>
                    <View
                      className={`rounded-full px-2.5 py-1 ${
                        enabled ? "bg-[#00A878]" : "bg-slate-200"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold ${
                          enabled ? "text-white" : "text-slate-600"
                        }`}
                      >
                        {enabled ? "ON" : "OFF"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Brand Colors (branding_json) */}
          <View className="gap-2">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
              Brand Colors (branding_json)
            </Text>
            <View className="flex-row flex-wrap gap-3 items-end">
              <View className="flex-1 min-w-[160px] flex-row items-end gap-2">
                <View
                  style={{ backgroundColor: primaryColor }}
                  className="h-9 w-9 rounded-xl border border-white/25"
                />
                <FieldInput
                  label="Primary Hex"
                  value={primaryColor}
                  onChangeText={setPrimaryColor}
                  placeholder="#10B981"
                />
              </View>
              <View className="flex-1 min-w-[160px] flex-row items-end gap-2">
                <View
                  style={{ backgroundColor: secondaryColor }}
                  className="h-9 w-9 rounded-xl border border-white/25"
                />
                <FieldInput
                  label="Secondary Hex"
                  value={secondaryColor}
                  onChangeText={setSecondaryColor}
                  placeholder="#22D3EE"
                />
              </View>
              <View className="flex-1 min-w-[160px] flex-row items-end gap-2">
                <View
                  style={{ backgroundColor: accentColor }}
                  className="h-9 w-9 rounded-xl border border-white/25"
                />
                <FieldInput
                  label="Accent Hex"
                  value={accentColor}
                  onChangeText={setAccentColor}
                  placeholder="#059669"
                />
              </View>
            </View>
          </View>

          <View className="self-start">
            <ActionButton
              label="Save Institution, Modules & Branding"
              onPress={() => saveTenantMut.mutate()}
              loading={saveTenantMut.isPending}
            />
          </View>
        </View>
      </SectionCard>

      <SectionCard
        title={editingFestId ? "Edit Festival Edition" : "Create Festival Edition"}
        subtitle="Manage festival editions, dates, and venue metadata"
      >
        <View className="gap-3">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Festival Name"
              value={festName}
              onChangeText={setFestName}
              placeholder="Alif"
            />
            <FieldInput
              label="Year / Edition"
              value={festYear}
              onChangeText={setFestYear}
              placeholder="2k26"
            />
          </View>
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Tagline"
              value={festTagline}
              onChangeText={setFestTagline}
              placeholder="Manhaj Art Fiesta"
            />
            <FieldInput
              label="Venue Address"
              value={festVenue}
              onChangeText={setFestVenue}
              placeholder="Nediyiruppu, Malappuram"
            />
          </View>
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Start ISO Timestamp"
              value={startAt}
              onChangeText={setStartAt}
            />
            <FieldInput
              label="End ISO Timestamp"
              value={endAt}
              onChangeText={setEndAt}
            />
          </View>
          <View className="flex-row gap-2 mt-1">
            <ActionButton
              label={editingFestId ? "Update Festival" : "Create Festival"}
              onPress={() => saveFestMut.mutate()}
              loading={saveFestMut.isPending}
            />
            {editingFestId && (
              <ActionButton
                label="Cancel"
                variant="outline"
                onPress={() => {
                  setEditingFestId(null);
                  setFestName("");
                }}
              />
            )}
          </View>
        </View>
      </SectionCard>

      <SectionCard title={`Festival Editions (${festivals.length})`}>
        <View className="gap-3">
          {festivals.map((f) => (
            <View
              key={f.id}
              className="flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4"
            >
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="text-base font-extrabold text-[#0F172A]">
                    {f.name} ({f.year})
                  </Text>
                  <View
                    className={`rounded-full px-2.5 py-0.5 ${
                      f.is_active ? "bg-[#00A878]/15" : "bg-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        f.is_active ? "text-[#00A878]" : "text-slate-600"
                      }`}
                    >
                      {f.is_active ? "ACTIVE" : "INACTIVE"}
                    </Text>
                  </View>
                </View>
                <Text className="text-xs text-[#64748B] mt-0.5">
                  {f.tagline || "—"} • {f.venue_address || "No venue set"}
                </Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                <ActionButton
                  small
                  variant="outline"
                  label="Edit"
                  onPress={() => {
                    setEditingFestId(f.id);
                    setFestName(f.name);
                    setFestYear(f.year);
                    setFestTagline(f.tagline ?? "");
                    setFestVenue(f.venue_address ?? "");
                    setStartAt(f.start_at);
                    setEndAt(f.end_at);
                  }}
                />
                <ActionButton
                  small
                  variant="secondary"
                  label={f.is_active ? "Deactivate" : "Activate"}
                  onPress={() =>
                    toggleActiveMut.mutate({ id: f.id, is_active: !f.is_active })
                  }
                />
                <ActionButton
                  small
                  variant="danger"
                  label="Delete"
                  onPress={() => deleteFestMut.mutate(f.id)}
                />
              </View>
            </View>
          ))}
        </View>
      </SectionCard>
    </View>
  );
}
