import React, { useMemo, useRef, useState } from "react";
import { View, Text, Platform, Image, Pressable } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type CompressedImageResult,
  compressImageFile,
  formatBytes,
} from "@/lib/imageCompressor";
import {
  adminCreatePortalUser,
  adminUpdatePortalUser,
  createGalleryLinkItem,
  createNotification,
  deleteGalleryItem,
  deleteNotification,
  getAdminGallery,
  getAdminNotifications,
  getRolesLookup,
  getTenantProfiles,
  updateGalleryItem,
  updateProfileAdmin,
  uploadGalleryImage,
} from "@/lib/api/adminApi";
import { getTeams } from "@/lib/api/publicApi";
import { RoleKey } from "@/types/database";
import {
  ActionButton,
  AdminSearchBar,
  ChipSelect,
  FeedbackBanner,
  FieldInput,
  PaginationBar,
  SectionCard,
  usePagination,
} from "./AdminPrimitives";

export function MediaAndUsersSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: gallery = [] } = useQuery({
    queryKey: ["admin-gallery"],
    queryFn: getAdminGallery,
  });
  const { data: notifications = [] } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: getAdminNotifications,
  });
  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-profiles"],
    queryFn: getTenantProfiles,
  });
  const { data: roles = [] } = useQuery({
    queryKey: ["roles-lookup"],
    queryFn: getRolesLookup,
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
  });

  // Search & Filter for Users
  const [userSearch, setUserSearch] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | RoleKey>("all");
  const [filterActive, setFilterActive] = useState<"all" | "active" | "disabled">("all");

  // Quick Add Portal User / Admin state
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRoleKey, setNewRoleKey] = useState<
    "super_admin" | "festival_admin" | "team_leader" | "judge" | "candidate" | "stage_manager" | "announcer"
  >("festival_admin");
  const [newTeamId, setNewTeamId] = useState("");

  // Inline Edit User state
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editProfileName, setEditProfileName] = useState("");
  const [editProfileEmail, setEditProfileEmail] = useState("");
  const [editProfileRole, setEditProfileRole] = useState<RoleKey>("festival_admin");
  const [editProfileTeamId, setEditProfileTeamId] = useState("");
  const [editProfilePassword, setEditProfilePassword] = useState("");
  const [editProfileActive, setEditProfileActive] = useState(true);

  // Gallery state & pagination
  const [photoTitle, setPhotoTitle] = useState("");
  const [photoDay, setPhotoDay] = useState("Day 1");
  const [photoUrl, setPhotoUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [compressEnabled, setCompressEnabled] = useState(true);
  const [compressedStats, setCompressedStats] =
    useState<CompressedImageResult | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryFilterDay, setGalleryFilterDay] = useState("all");

  const galleryDays = useMemo(
    () =>
      Array.from(
        new Set(gallery.map((g) => g.day_label).filter(Boolean) as string[])
      ),
    [gallery]
  );

  const filteredGallery = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    return gallery.filter((g) => {
      if (galleryFilterDay !== "all" && g.day_label !== galleryFilterDay) {
        return false;
      }
      if (q) {
        const hay = `${g.title} ${g.day_label ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gallery, galleryFilterDay, gallerySearch]);

  const {
    page: galleryPage,
    setPage: setGalleryPage,
    totalPages: galleryTotalPages,
    pagedItems: pagedGallery,
    totalCount: galleryTotalCount,
  } = usePagination(filteredGallery, 25);

  // Notification state
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifPriority, setNotifPriority] = useState<"normal" | "urgent">(
    "normal"
  );

  const filteredProfiles = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (filterRole !== "all" && p.role_key !== filterRole) return false;
      if (filterActive === "active" && !p.is_active) return false;
      if (filterActive === "disabled" && p.is_active) return false;
      if (q) {
        const hay = `${p.full_name} ${p.email ?? ""} ${p.role_key}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [profiles, filterRole, filterActive, userSearch]);

  const { page, setPage, totalPages, pagedItems, totalCount } = usePagination(
    filteredProfiles,
    25
  );

  const uploadMut = useMutation({
    mutationFn: async () => {
      if (!photoTitle.trim()) throw new Error("Photo title is required.");
      if (selectedFile) {
        const prepared =
          compressEnabled && compressedStats
            ? compressedStats
            : await compressImageFile(selectedFile, {
                maxDimension: 2048,
                quality: 0.82,
                enabled: compressEnabled,
              });
        return uploadGalleryImage({
          festival_id: festivalId,
          file: prepared.blob,
          fileName: prepared.fileName,
          contentType: prepared.mime,
          title: photoTitle,
          day_label: photoDay,
        });
      }
      if (!photoUrl.trim()) {
        throw new Error("Choose an image file or provide an image URL.");
      }
      return createGalleryLinkItem({
        festival_id: festivalId,
        public_url: photoUrl,
        title: photoTitle,
        day_label: photoDay,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-gallery"] });
      queryClient.invalidateQueries({ queryKey: ["public-gallery"] });
      setPhotoTitle("");
      setPhotoUrl("");
      setSelectedFile(null);
      setCompressedStats(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMsg({ ok: "Gallery photo saved & published live!" });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addNotifMut = useMutation({
    mutationFn: () => {
      if (!notifTitle.trim() || !notifBody.trim()) {
        throw new Error("Title and message body are required.");
      }
      return createNotification({
        festival_id: festivalId,
        target_role: "all",
        candidate_slug: null,
        title: notifTitle.trim(),
        body: notifBody.trim(),
        priority: notifPriority,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      setNotifTitle("");
      setNotifBody("");
      setMsg({ ok: "Announcement published." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const roleMut = useMutation({
    mutationFn: ({ id, role_key }: { id: string; role_key: RoleKey }) =>
      updateProfileAdmin(id, { role_key }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
      setMsg({ ok: "User role updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const createPortalUserMut = useMutation({
    mutationFn: () => {
      if (!newFullName.trim() || !newEmail.trim()) {
        throw new Error("Full name and email address are required.");
      }
      if (newPassword.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }
      return adminCreatePortalUser({
        full_name: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role_key: newRoleKey,
        team_id: newTeamId || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin-team-leaders"] });
      setNewFullName("");
      setNewEmail("");
      setNewPassword("");
      setNewTeamId("");
      setMsg({ ok: "Portal user created & activated immediately." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const saveProfileEditMut = useMutation({
    mutationFn: () => {
      if (!editingProfileId || !editProfileName.trim()) {
        throw new Error("Full name cannot be empty.");
      }
      if (editProfilePassword.trim() && editProfilePassword.trim().length < 6) {
        throw new Error("New password must be at least 6 characters.");
      }
      return adminUpdatePortalUser({
        user_id: editingProfileId,
        full_name: editProfileName.trim(),
        email: editProfileEmail.trim() || null,
        role_key: editProfileRole,
        team_id: editProfileTeamId || null,
        is_active: editProfileActive,
        new_password: editProfilePassword.trim() || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin-team-leaders"] });
      setEditingProfileId(null);
      setEditProfilePassword("");
      setMsg({ ok: "User account & profile updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      {/* Gallery Upload */}
      <SectionCard
        title={`Gallery & Storage Uploads (${gallery.length})`}
        subtitle="Upload images directly to the Supabase 'gallery' storage bucket (live realtime sync)"
      >
        <View className="gap-3 mb-4">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Photo Title"
              value={photoTitle}
              onChangeText={setPhotoTitle}
              placeholder="Stage 1 Finale"
            />
            <FieldInput
              label="Day Label (use 'downloads' for Brochures)"
              value={photoDay}
              onChangeText={setPhotoDay}
              placeholder="Day 1 or downloads"
            />
          </View>

          <ChipSelect
            label="Quick Label Preset"
            value={photoDay}
            onChange={setPhotoDay}
            options={[
              { value: "Day 1", label: "Day 1" },
              { value: "Day 2", label: "Day 2" },
              { value: "Day 3", label: "Day 3" },
              { value: "downloads", label: "downloads (Brochure/PDF)" },
            ]}
          />

          {Platform.OS === "web" && (
            <View className="rounded-xl border border-dashed border-[#00A878]/35 bg-[#F8FAFC] p-3 gap-2">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs font-bold text-[#334155]">
                  Choose Image File (uploads to Supabase Storage):
                </Text>
                <Pressable
                  onPress={async () => {
                    const nextEnabled = !compressEnabled;
                    setCompressEnabled(nextEnabled);
                    if (selectedFile) {
                      setCompressing(true);
                      try {
                        const res = await compressImageFile(selectedFile, {
                          maxDimension: 2048,
                          quality: 0.82,
                          enabled: nextEnabled,
                        });
                        setCompressedStats(res);
                      } catch {
                        setCompressedStats(null);
                      } finally {
                        setCompressing(false);
                      }
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1 border ${
                    compressEnabled
                      ? "border-[#00A878]/35 bg-[#00A878]/10"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-extrabold ${
                      compressEnabled ? "text-[#00A878]" : "text-slate-600"
                    }`}
                  >
                    {compressEnabled
                      ? "Auto-Compress WebP: ON"
                      : "Keep Original: ON"}
                  </Text>
                </Pressable>
              </View>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0] ?? null;
                  setSelectedFile(file);
                  setCompressedStats(null);
                  if (!file) return;
                  setCompressing(true);
                  try {
                    const res = await compressImageFile(file, {
                      maxDimension: 2048,
                      quality: 0.82,
                      enabled: compressEnabled,
                    });
                    setCompressedStats(res);
                  } catch (err) {
                    setMsg({
                      err:
                        err instanceof Error
                          ? err.message
                          : "Image compression failed",
                    });
                  } finally {
                    setCompressing(false);
                  }
                }}
              />
              {compressing && (
                <Text className="text-[11px] font-bold text-[#0038FF]">
                  Optimizing image for web...
                </Text>
              )}
              {compressedStats && !compressing && (
                <View className="flex-row flex-wrap items-center gap-2 rounded-lg bg-white border border-emerald-200 px-2.5 py-1.5">
                  <Text className="text-[11px] font-bold text-slate-600">
                    Original: {formatBytes(compressedStats.originalBytes)}
                  </Text>
                  <Text className="text-[11px] font-black text-[#00A878]">
                    → {compressedStats.ext.toUpperCase()}:{" "}
                    {formatBytes(compressedStats.compressedBytes)}
                    {compressedStats.savedPercent > 0
                      ? ` (-${compressedStats.savedPercent}%)`
                      : ""}
                  </Text>
                  <Text className="text-[10px] font-semibold text-slate-500">
                    ({compressedStats.width}×{compressedStats.height}px)
                  </Text>
                </View>
              )}
            </View>
          )}

          <FieldInput
            label="Or External Image URL"
            value={photoUrl}
            onChangeText={setPhotoUrl}
            placeholder="https://..."
          />

          <View className="self-start">
            <ActionButton
              label={
                selectedFile
                  ? `Upload "${selectedFile.name}"`
                  : "Save Gallery Photo"
              }
              onPress={() => uploadMut.mutate()}
              loading={uploadMut.isPending}
            />
          </View>
        </View>

        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={gallerySearch}
            onChangeText={(v) => {
              setGallerySearch(v);
              setGalleryPage(1);
            }}
            placeholder="Search gallery items & downloads by title or label..."
          />
          {galleryDays.length > 0 && (
            <ChipSelect
              label="Filter Label"
              value={galleryFilterDay}
              onChange={(v) => {
                setGalleryFilterDay(v);
                setGalleryPage(1);
              }}
              options={[
                { value: "all", label: "All Labels" },
                ...galleryDays.map((d) => ({ value: d, label: d })),
              ]}
            />
          )}
        </View>

        <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pagedGallery.map((g) => (
            <View
              key={g.id}
              className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] overflow-hidden"
            >
              <Image
                source={{ uri: g.public_url }}
                className="h-36 w-full bg-white"
                resizeMode="cover"
              />
              <View className="p-3 gap-2">
                <Text className="text-xs font-extrabold text-[#0F172A]">
                  {g.title} ({g.day_label || "—"})
                </Text>
                <View className="flex-row gap-2">
                  <ActionButton
                    small
                    variant="outline"
                    label={g.is_public ? "Hide" : "Show"}
                    onPress={() =>
                      updateGalleryItem(g.id, { is_public: !g.is_public }).then(
                        () => {
                          queryClient.invalidateQueries({
                            queryKey: ["admin-gallery"],
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["public-gallery"],
                          });
                        }
                      )
                    }
                  />
                  <ActionButton
                    small
                    variant="danger"
                    label="Delete"
                    onPress={() =>
                      deleteGalleryItem(g).then(() => {
                        queryClient.invalidateQueries({
                          queryKey: ["admin-gallery"],
                        });
                        queryClient.invalidateQueries({
                          queryKey: ["public-gallery"],
                        });
                      })
                    }
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        <PaginationBar
          page={galleryPage}
          totalPages={galleryTotalPages}
          totalCount={galleryTotalCount}
          onPageChange={setGalleryPage}
        />
      </SectionCard>

      {/* Announcements / Notifications */}
      <SectionCard title={`Announcements (${notifications.length})`}>
        <View className="gap-3 mb-4">
          <FieldInput
            label="Announcement Title"
            value={notifTitle}
            onChangeText={setNotifTitle}
            placeholder="Stage 2 Reporting Call"
          />
          <FieldInput
            label="Message Body"
            value={notifBody}
            onChangeText={setNotifBody}
            multiline
            placeholder="All Junior Arabic Elocution participants report at Qalam Hall."
          />
          <ChipSelect
            label="Priority"
            value={notifPriority}
            onChange={setNotifPriority}
            options={[
              { value: "normal", label: "Normal" },
              { value: "urgent", label: "Urgent" },
            ]}
          />
          <View className="self-start">
            <ActionButton
              label="Publish Announcement"
              onPress={() => addNotifMut.mutate()}
              loading={addNotifMut.isPending}
            />
          </View>
        </View>

        <View className="gap-2">
          {notifications.map((n) => (
            <View
              key={n.id}
              className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5"
            >
              <View className="flex-1 pr-2">
                <Text className="text-xs font-extrabold text-[#0F172A]">
                  [{n.priority.toUpperCase()}] {n.title}
                </Text>
                <Text className="text-[11px] text-[#64748B]">{n.body}</Text>
              </View>
              <ActionButton
                small
                variant="danger"
                label="Delete"
                onPress={() =>
                  deleteNotification(n.id).then(() => {
                    queryClient.invalidateQueries({
                      queryKey: ["admin-notifications"],
                    });
                    queryClient.invalidateQueries({
                      queryKey: ["public-notifications"],
                    });
                  })
                }
              />
            </View>
          ))}
        </View>
      </SectionCard>

      {/* Quick Add Portal User / Admin */}
      <SectionCard
        title="Quick Add Portal User / Admin"
        subtitle="Create an immediately active Super Admin, Festival Admin, Team Leader, Judge, or Candidate"
      >
        <View className="gap-3">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Full Name"
              value={newFullName}
              onChangeText={setNewFullName}
              placeholder="e.g. Muhammed Shamil"
            />
            <FieldInput
              label="Email Address"
              value={newEmail}
              onChangeText={setNewEmail}
              placeholder="admin@campus.edu"
              keyboardType="email-address"
            />
            <FieldInput
              label="Password (min 6)"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="msa2026"
            />
          </View>
          <ChipSelect
            label="Role"
            value={newRoleKey}
            onChange={setNewRoleKey}
            options={[
              { value: "super_admin", label: "Super Admin" },
              { value: "festival_admin", label: "Festival Admin" },
              { value: "team_leader", label: "Team Leader" },
              { value: "judge", label: "Judge" },
              { value: "candidate", label: "Candidate" },
              { value: "stage_manager", label: "Stage Manager" },
              { value: "announcer", label: "Announcer" },
            ]}
          />
          {teams.length > 0 && (
            <ChipSelect
              label="Team (Optional)"
              value={newTeamId}
              onChange={setNewTeamId}
              options={[
                { value: "", label: "No Team" },
                ...teams.map((t) => ({ value: t.id, label: t.name })),
              ]}
            />
          )}
          <View className="self-start">
            <ActionButton
              label="Create & Activate User"
              onPress={() => createPortalUserMut.mutate()}
              loading={createPortalUserMut.isPending}
            />
          </View>
        </View>
      </SectionCard>

      {/* Users & Roles */}
      <SectionCard
        title={`Users & Role-Based Access (${profiles.length})`}
        subtitle="Search, filter, promote roles, full-edit accounts, or enable/disable portal access (25/page)"
      >
        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={userSearch}
            onChangeText={(v) => {
              setUserSearch(v);
              setPage(1);
            }}
            placeholder="Search users by name, email, or role..."
          />
          <View className="flex-row flex-wrap gap-3">
            <ChipSelect
              label="Filter Role"
              value={filterRole}
              onChange={(v) => {
                setFilterRole(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Roles" },
                ...roles.map((r) => ({ value: r.key, label: r.label })),
              ]}
            />
            <ChipSelect
              label="Status"
              value={filterActive}
              onChange={(v) => {
                setFilterActive(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All" },
                { value: "active", label: "Active" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </View>
        </View>

        <View className="gap-3">
          {pagedItems.map((p) => {
            const isEditing = editingProfileId === p.id;
            const teamName = teams.find((t) => t.id === p.team_id)?.name;
            return (
              <View
                key={p.id}
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5 gap-2"
              >
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View>
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {p.full_name}
                    </Text>
                    <Text className="text-[11px] text-[#475569]">
                      {p.email || "No email"} • Current:{" "}
                      <Text className="font-bold text-[#0038FF]">
                        {p.role_key}
                      </Text>
                      {teamName ? ` • ${teamName}` : ""}
                      {!p.is_active ? " • DISABLED" : ""}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingProfileId(null);
                        } else {
                          setEditingProfileId(p.id);
                          setEditProfileName(p.full_name);
                          setEditProfileEmail(p.email ?? "");
                          setEditProfileRole(p.role_key);
                          setEditProfileTeamId(p.team_id ?? "");
                          setEditProfileActive(p.is_active);
                          setEditProfilePassword("");
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant={p.is_active ? "outline" : "primary"}
                      label={p.is_active ? "Disable" : "Enable"}
                      onPress={() =>
                        updateProfileAdmin(p.id, { is_active: !p.is_active }).then(
                          () =>
                            queryClient.invalidateQueries({
                              queryKey: ["admin-profiles"],
                            })
                        )
                      }
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2.5">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Full Name"
                        value={editProfileName}
                        onChangeText={setEditProfileName}
                      />
                      <FieldInput
                        label="Email Address"
                        value={editProfileEmail}
                        onChangeText={setEditProfileEmail}
                        keyboardType="email-address"
                      />
                      <FieldInput
                        label="New Password (Optional)"
                        value={editProfilePassword}
                        onChangeText={setEditProfilePassword}
                        placeholder="Leave blank to keep"
                      />
                    </View>
                    {roles.length > 0 && (
                      <ChipSelect
                        label="Role"
                        value={editProfileRole}
                        onChange={setEditProfileRole}
                        options={roles.map((r) => ({
                          value: r.key,
                          label: r.label,
                        }))}
                      />
                    )}
                    {teams.length > 0 && (
                      <ChipSelect
                        label="Team Assignment"
                        value={editProfileTeamId}
                        onChange={setEditProfileTeamId}
                        options={[
                          { value: "", label: "No Team" },
                          ...teams.map((t) => ({ value: t.id, label: t.name })),
                        ]}
                      />
                    )}
                    <ChipSelect
                      label="Account Status"
                      value={editProfileActive ? "active" : "disabled"}
                      onChange={(v) => setEditProfileActive(v === "active")}
                      options={[
                        { value: "active", label: "Active" },
                        { value: "disabled", label: "Disabled" },
                      ]}
                    />
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save User Account"
                        onPress={() => saveProfileEditMut.mutate()}
                        loading={saveProfileEditMut.isPending}
                      />
                    </View>
                  </View>
                )}

                <View className="flex-row flex-wrap gap-1.5">
                  {roles.map((r) => (
                    <ActionButton
                      key={r.key}
                      small
                      variant={p.role_key === r.key ? "primary" : "outline"}
                      label={r.label}
                      onPress={() =>
                        roleMut.mutate({ id: p.id, role_key: r.key })
                      }
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>

        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </SectionCard>
    </View>
  );
}
