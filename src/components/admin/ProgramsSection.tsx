import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCategory,
  createItem,
  createScoringCriterion,
  deleteCategory,
  deleteItem,
  deleteScoringCriterion,
  getScoringCriteria,
  getScoringRuleRevisions,
  getScoringRules,
  updateCategory,
  updateItem,
  upsertScoringRule,
} from "@/lib/api/adminApi";
import { getCategories, getItems } from "@/lib/api/publicApi";
import { GradeThreshold, ItemType } from "@/types/database";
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

export function ProgramsSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: rules = [] } = useQuery({
    queryKey: ["admin-scoring-rules"],
    queryFn: getScoringRules,
  });
  const { data: revisions = [] } = useQuery({
    queryKey: ["admin-scoring-revisions"],
    queryFn: getScoringRuleRevisions,
  });

  // Search & filter for items
  const [itemSearch, setItemSearch] = useState("");
  const [filterCatId, setFilterCatId] = useState("all");
  const [filterType, setFilterType] = useState<"all" | ItemType>("all");

  // Category state
  const [catName, setCatName] = useState("");
  const [catCode, setCatCode] = useState("");
  const [catOrder, setCatOrder] = useState("4");

  // Item state
  const [itemName, setItemName] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [itemCatId, setItemCatId] = useState("");
  const [itemType, setItemType] = useState<ItemType>("stage");
  const [isGroup, setIsGroup] = useState<"individual" | "group">("individual");
  const [maxParticipants, setMaxParticipants] = useState("1");

  // Criteria state
  const [selectedItemForCriteria, setSelectedItemForCriteria] = useState("");
  const [critLabel, setCritLabel] = useState("");
  const [critMax, setCritMax] = useState("25");

  // Edit category & item state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatCode, setEditCatCode] = useState("");
  const [editCatOrder, setEditCatOrder] = useState("0");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemName, setEditItemName] = useState("");
  const [editItemCode, setEditItemCode] = useState("");
  const [editItemCatId, setEditItemCatId] = useState("");
  const [editItemType, setEditItemType] = useState<ItemType>("stage");
  const [editIsGroup, setEditIsGroup] = useState<"individual" | "group">(
    "individual"
  );
  const [editMaxPart, setEditMaxPart] = useState("1");

  // Points & Grading Config Editor state
  const [selectedRuleId, setSelectedRuleId] = useState("");
  const [ruleName, setRuleName] = useState("Standard Individual Rule");
  const [ruleIsGroup, setRuleIsGroup] = useState<"individual" | "group">("individual");
  const [pts1, setPts1] = useState("5");
  const [pts2, setPts2] = useState("3");
  const [pts3, setPts3] = useState("1");
  const [aPlusMin, setAPlusMin] = useState("90");
  const [aPlusPts, setAPlusPts] = useState("7");
  const [aMin, setAMin] = useState("75");
  const [aPts, setAPts] = useState("5");
  const [bMin, setBMin] = useState("60");
  const [bPts, setBPts] = useState("3");
  const [cMin, setCMin] = useState("50");
  const [cPts, setCPts] = useState("1");
  const [boostMultiplier, setBoostMultiplier] = useState("1.5");
  const [boostItemIds, setBoostItemIds] = useState<string[]>([]);
  const [changeReason, setChangeReason] = useState("");

  useEffect(() => {
    const target = rules.find((r) => r.id === selectedRuleId) ?? rules[0];
    if (!target) return;
    setSelectedRuleId(target.id);
    setRuleName(target.name);
    setRuleIsGroup(target.is_group_rule ? "group" : "individual");
    setPts1(String(target.position_points_json?.["1"] ?? 5));
    setPts2(String(target.position_points_json?.["2"] ?? 3));
    setPts3(String(target.position_points_json?.["3"] ?? 1));

    const findGrade = (g: string, defMin: number, defPts: number) => {
      const m = (target.grade_thresholds_json ?? []).find((t) => t.grade === g);
      return {
        min: String(m?.min_percent ?? defMin),
        pts: String(m?.points ?? defPts),
      };
    };
    const ap = findGrade("A+", 90, 7);
    const a = findGrade("A", 75, 5);
    const b = findGrade("B", 60, 3);
    const c = findGrade("C", 50, 1);
    setAPlusMin(ap.min);
    setAPlusPts(ap.pts);
    setAMin(a.min);
    setAPts(a.pts);
    setBMin(b.min);
    setBPts(b.pts);
    setCMin(c.min);
    setCPts(c.pts);
    setBoostMultiplier(String(target.boost_multiplier ?? 1.5));
    setBoostItemIds(Array.isArray(target.boost_item_ids) ? target.boost_item_ids : []);
  }, [rules, selectedRuleId]);

  const activeItemId = selectedItemForCriteria || items[0]?.id || "";
  const { data: criteria = [] } = useQuery({
    queryKey: ["admin-criteria", activeItemId],
    queryFn: () => getScoringCriteria(activeItemId),
    enabled: Boolean(activeItemId),
  });

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((it) => {
      if (filterCatId !== "all" && it.category_id !== filterCatId) return false;
      if (filterType !== "all" && it.item_type !== filterType) return false;
      if (q && !`${it.name} ${it.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, itemSearch, filterCatId, filterType]);

  const {
    page,
    setPage,
    totalPages,
    pagedItems,
    totalCount,
  } = usePagination(filteredItems, 25);

  const addCategoryMut = useMutation({
    mutationFn: () => {
      if (!catName.trim() || !catCode.trim()) {
        throw new Error("Category name and code are required.");
      }
      return createCategory({
        festival_id: festivalId,
        name: catName.trim(),
        name_ml: null,
        name_ar: null,
        code: catCode.trim().toUpperCase(),
        sort_order: Number(catOrder) || 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      setCatName("");
      setCatCode("");
      setMsg({ ok: "Category added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delCategoryMut = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      setMsg({ ok: "Category deleted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addItemMut = useMutation({
    mutationFn: () => {
      const catId = itemCatId || categories[0]?.id;
      if (!catId || !itemName.trim() || !itemCode.trim()) {
        throw new Error("Item name, code, and category are required.");
      }
      return createItem({
        festival_id: festivalId,
        category_id: catId,
        name: itemName.trim(),
        name_ml: null,
        name_ar: null,
        item_type: itemType,
        is_group: isGroup === "group",
        max_participants: Number(maxParticipants) || 1,
        code: itemCode.trim().toUpperCase(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-items"] });
      setItemName("");
      setItemCode("");
      setMsg({ ok: "Competition item added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delItemMut = useMutation({
    mutationFn: deleteItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-items"] });
      setMsg({ ok: "Item deleted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const editCatMut = useMutation({
    mutationFn: () => {
      if (!editingCatId || !editCatName.trim() || !editCatCode.trim()) {
        throw new Error("Category name and code are required.");
      }
      return updateCategory(editingCatId, {
        name: editCatName.trim(),
        code: editCatCode.trim().toUpperCase(),
        sort_order: Number(editCatOrder) || 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      queryClient.invalidateQueries({ queryKey: ["public-results"] });
      setEditingCatId(null);
      setMsg({ ok: "Category updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const editItemMut = useMutation({
    mutationFn: () => {
      if (!editingItemId || !editItemName.trim() || !editItemCode.trim()) {
        throw new Error("Item name and code are required.");
      }
      return updateItem(editingItemId, {
        name: editItemName.trim(),
        code: editItemCode.trim().toUpperCase(),
        category_id: editItemCatId,
        item_type: editItemType,
        is_group: editIsGroup === "group",
        max_participants: Number(editMaxPart) || 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-items"] });
      queryClient.invalidateQueries({ queryKey: ["public-results"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      setEditingItemId(null);
      setMsg({ ok: "Program item updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addCriterionMut = useMutation({
    mutationFn: () => {
      if (!activeItemId || !critLabel.trim()) {
        throw new Error("Select an item and enter a criterion label.");
      }
      return createScoringCriterion({
        item_id: activeItemId,
        label: critLabel.trim(),
        max_marks: Number(critMax) || 25,
        sort_order: criteria.length + 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-criteria", activeItemId],
      });
      setCritLabel("");
      setMsg({ ok: "Scoring criterion added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delCriterionMut = useMutation({
    mutationFn: deleteScoringCriterion,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-criteria", activeItemId],
      });
    },
  });

  const saveRuleMut = useMutation({
    mutationFn: (asNew: boolean) => {
      if (!ruleName.trim()) throw new Error("Rule name is required.");
      const thresholds: GradeThreshold[] = [
        { grade: "A+", min_percent: Number(aPlusMin) || 90, points: Number(aPlusPts) || 7 },
        { grade: "A", min_percent: Number(aMin) || 75, points: Number(aPts) || 5 },
        { grade: "B", min_percent: Number(bMin) || 60, points: Number(bPts) || 3 },
        { grade: "C", min_percent: Number(cMin) || 50, points: Number(cPts) || 1 },
      ];
      return upsertScoringRule(
        {
          id: asNew ? undefined : selectedRuleId || undefined,
          festival_id: festivalId,
          name: ruleName.trim(),
          is_group_rule: ruleIsGroup === "group",
          position_points_json: {
            "1": Number(pts1) || 0,
            "2": Number(pts2) || 0,
            "3": Number(pts3) || 0,
          },
          grade_thresholds_json: thresholds,
          boost_item_ids: boostItemIds,
          boost_multiplier: Number(boostMultiplier) || 1.5,
        },
        changeReason.trim() || "Updated points & grading configuration"
      );
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["admin-scoring-rules"] });
      queryClient.invalidateQueries({ queryKey: ["admin-scoring-revisions"] });
      setSelectedRuleId(saved.id);
      setChangeReason("");
      setMsg({ ok: "Points & grading config saved with audit revision." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const catMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      {/* Categories */}
      <SectionCard title={`Categories (${categories.length})`}>
        <View className="flex-row flex-wrap gap-3 mb-4">
          <FieldInput
            label="Name"
            value={catName}
            onChangeText={setCatName}
            placeholder="General"
          />
          <FieldInput
            label="Code"
            value={catCode}
            onChangeText={setCatCode}
            placeholder="GEN"
          />
          <FieldInput
            label="Order"
            value={catOrder}
            onChangeText={setCatOrder}
            keyboardType="numeric"
          />
        </View>
        <ActionButton
          label="Add Category"
          onPress={() => addCategoryMut.mutate()}
          loading={addCategoryMut.isPending}
        />

        <View className="mt-4 flex-row flex-wrap gap-2">
          {categories.map((cat) => (
            <View
              key={cat.id}
              className="flex-row items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5"
            >
              <Text className="text-xs font-bold text-[#0F172A]">
                {cat.code} • {cat.name}
              </Text>
              <Pressable
                onPress={() => {
                  if (editingCatId === cat.id) {
                    setEditingCatId(null);
                  } else {
                    setEditingCatId(cat.id);
                    setEditCatName(cat.name);
                    setEditCatCode(cat.code);
                    setEditCatOrder(String(cat.sort_order));
                  }
                }}
              >
                <Text className="text-[11px] font-bold text-[#0038FF]">
                  Edit
                </Text>
              </Pressable>
              <Pressable onPress={() => delCategoryMut.mutate(cat.id)}>
                <Text className="text-xs font-extrabold text-[#E6007E]">×</Text>
              </Pressable>
            </View>
          ))}
        </View>

        {editingCatId && (
          <View className="mt-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 gap-2.5">
            <View className="flex-row flex-wrap gap-2">
              <FieldInput
                label="Category Name"
                value={editCatName}
                onChangeText={setEditCatName}
              />
              <FieldInput
                label="Code"
                value={editCatCode}
                onChangeText={setEditCatCode}
              />
              <FieldInput
                label="Order"
                value={editCatOrder}
                onChangeText={setEditCatOrder}
                keyboardType="numeric"
              />
            </View>
            <View className="flex-row gap-2">
              <ActionButton
                small
                label="Save Category"
                onPress={() => editCatMut.mutate()}
                loading={editCatMut.isPending}
              />
              <ActionButton
                small
                variant="outline"
                label="Cancel"
                onPress={() => setEditingCatId(null)}
              />
            </View>
          </View>
        )}
      </SectionCard>

      {/* Competition Items */}
      <SectionCard
        title={`Competition Items (${items.length})`}
        subtitle="Create, filter, search, edit & paginate competition programs (25 per page)"
      >
        <View className="gap-3 mb-5 border-b border-slate-200/70 pb-5">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Item Name"
              value={itemName}
              onChangeText={setItemName}
              placeholder="Speech English"
            />
            <FieldInput
              label="Code"
              value={itemCode}
              onChangeText={setItemCode}
              placeholder="STG-11"
            />
            <FieldInput
              label="Max Participants"
              value={maxParticipants}
              onChangeText={setMaxParticipants}
              keyboardType="numeric"
            />
          </View>
          {categories.length > 0 && (
            <ChipSelect
              label="Category"
              value={itemCatId || categories[0].id}
              onChange={setItemCatId}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
          )}
          <View className="flex-row flex-wrap gap-4">
            <ChipSelect
              label="Type"
              value={itemType}
              onChange={setItemType}
              options={[
                { value: "stage", label: "Stage" },
                { value: "off_stage", label: "Off-Stage" },
              ]}
            />
            <ChipSelect
              label="Format"
              value={isGroup}
              onChange={setIsGroup}
              options={[
                { value: "individual", label: "Individual" },
                { value: "group", label: "Group" },
              ]}
            />
          </View>
          <View className="self-start">
            <ActionButton
              label="Add Program Item"
              onPress={() => addItemMut.mutate()}
              loading={addItemMut.isPending}
            />
          </View>
        </View>

        {/* Search & Filter Bar */}
        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={itemSearch}
            onChangeText={(v) => {
              setItemSearch(v);
              setPage(1);
            }}
            placeholder="Search programs by name or code..."
          />
          <View className="flex-row flex-wrap gap-3">
            <ChipSelect
              label="Filter Category"
              value={filterCatId}
              onChange={(v) => {
                setFilterCatId(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <ChipSelect
              label="Filter Type"
              value={filterType}
              onChange={(v) => {
                setFilterType(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Types" },
                { value: "stage", label: "Stage" },
                { value: "off_stage", label: "Off-Stage" },
              ]}
            />
          </View>
        </View>

        <View className="gap-2">
          {pagedItems.map((item) => {
            const isEditing = editingItemId === item.id;
            return (
              <View
                key={item.id}
                className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5 gap-2.5"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {item.code} • {item.name}
                    </Text>
                    <Text className="text-[11px] text-[#64748B]">
                      {catMap.get(item.category_id)?.name ?? "—"} • {item.item_type} •{" "}
                      {item.is_group
                        ? `Group (${item.max_participants})`
                        : "Individual"}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingItemId(null);
                        } else {
                          setEditingItemId(item.id);
                          setEditItemName(item.name);
                          setEditItemCode(item.code);
                          setEditItemCatId(item.category_id);
                          setEditItemType(item.item_type);
                          setEditIsGroup(item.is_group ? "group" : "individual");
                          setEditMaxPart(String(item.max_participants));
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delItemMut.mutate(item.id)}
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2.5">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Item Name"
                        value={editItemName}
                        onChangeText={setEditItemName}
                      />
                      <FieldInput
                        label="Code"
                        value={editItemCode}
                        onChangeText={setEditItemCode}
                      />
                      <FieldInput
                        label="Max Participants"
                        value={editMaxPart}
                        onChangeText={setEditMaxPart}
                        keyboardType="numeric"
                      />
                    </View>
                    {categories.length > 0 && (
                      <ChipSelect
                        label="Category"
                        value={editItemCatId}
                        onChange={setEditItemCatId}
                        options={categories.map((c) => ({
                          value: c.id,
                          label: c.name,
                        }))}
                      />
                    )}
                    <View className="flex-row flex-wrap gap-4">
                      <ChipSelect
                        label="Type"
                        value={editItemType}
                        onChange={setEditItemType}
                        options={[
                          { value: "stage", label: "Stage" },
                          { value: "off_stage", label: "Off-Stage" },
                        ]}
                      />
                      <ChipSelect
                        label="Format"
                        value={editIsGroup}
                        onChange={setEditIsGroup}
                        options={[
                          { value: "individual", label: "Individual" },
                          { value: "group", label: "Group" },
                        ]}
                      />
                    </View>
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Item"
                        onPress={() => editItemMut.mutate()}
                        loading={editItemMut.isPending}
                      />
                    </View>
                  </View>
                )}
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

      {/* Points & Grading Config Editor */}
      <SectionCard
        title="Points & Grading Config Editor"
        subtitle="Configure 1st/2nd/3rd position points, A+/A/B/C grade thresholds, boost items & change-reason history"
      >
        <View className="gap-4">
          {rules.length > 0 && (
            <ChipSelect
              label="Select Rule Profile"
              value={selectedRuleId}
              onChange={setSelectedRuleId}
              options={rules.map((r) => ({
                value: r.id,
                label: `${r.name} (${r.is_group_rule ? "Group" : "Individual"})`,
              }))}
            />
          )}

          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Rule Name"
              value={ruleName}
              onChangeText={setRuleName}
            />
            <ChipSelect
              label="Rule Type"
              value={ruleIsGroup}
              onChange={setRuleIsGroup}
              options={[
                { value: "individual", label: "Individual" },
                { value: "group", label: "Group" },
              ]}
            />
          </View>

          <View className="flex-row flex-wrap gap-3">
            <FieldInput label="1st Place Pts" value={pts1} onChangeText={setPts1} keyboardType="numeric" />
            <FieldInput label="2nd Place Pts" value={pts2} onChangeText={setPts2} keyboardType="numeric" />
            <FieldInput label="3rd Place Pts" value={pts3} onChangeText={setPts3} keyboardType="numeric" />
            <FieldInput label="Boost Multiplier" value={boostMultiplier} onChangeText={setBoostMultiplier} keyboardType="numeric" />
          </View>

          <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
            Grade Thresholds (Min % &amp; Bonus Points)
          </Text>
          <View className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <View className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 gap-2">
              <Text className="text-xs font-extrabold text-[#FF5500]">Grade A+</Text>
              <FieldInput label="Min %" value={aPlusMin} onChangeText={setAPlusMin} keyboardType="numeric" />
              <FieldInput label="Points" value={aPlusPts} onChangeText={setAPlusPts} keyboardType="numeric" />
            </View>
            <View className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 gap-2">
              <Text className="text-xs font-extrabold text-[#00A878]">Grade A</Text>
              <FieldInput label="Min %" value={aMin} onChangeText={setAMin} keyboardType="numeric" />
              <FieldInput label="Points" value={aPts} onChangeText={setAPts} keyboardType="numeric" />
            </View>
            <View className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 gap-2">
              <Text className="text-xs font-extrabold text-[#0038FF]">Grade B</Text>
              <FieldInput label="Min %" value={bMin} onChangeText={setBMin} keyboardType="numeric" />
              <FieldInput label="Points" value={bPts} onChangeText={setBPts} keyboardType="numeric" />
            </View>
            <View className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 gap-2">
              <Text className="text-xs font-extrabold text-[#475569]">Grade C</Text>
              <FieldInput label="Min %" value={cMin} onChangeText={setCMin} keyboardType="numeric" />
              <FieldInput label="Points" value={cPts} onChangeText={setCPts} keyboardType="numeric" />
            </View>
          </View>

          {/* Boost Items selector */}
          {items.length > 0 && (
            <View className="gap-2">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
                Boost Items ({boostItemIds.length} selected — multiplied by {boostMultiplier}x on tabulation)
              </Text>
              <View className="flex-row flex-wrap gap-1.5">
                {items.slice(0, 40).map((it) => {
                  const active = boostItemIds.includes(it.id);
                  return (
                    <Pressable
                      key={it.id}
                      onPress={() =>
                        setBoostItemIds((prev) =>
                          prev.includes(it.id)
                            ? prev.filter((id) => id !== it.id)
                            : [...prev, it.id]
                        )
                      }
                      className={`rounded-full px-3 py-1 border ${
                        active
                          ? "bg-[#FFD100] border-[#FFD100]"
                          : "bg-[#F8FAFC] border-slate-200/80"
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold ${
                          active ? "text-[#0038FF]" : "text-[#334155]"
                        }`}
                      >
                        {it.code} {it.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <FieldInput
            label="Change Reason (Audit Log)"
            value={changeReason}
            onChangeText={setChangeReason}
            placeholder="e.g. Increased A+ threshold to 90% and boosted Grand Finale items"
          />

          <View className="flex-row flex-wrap gap-2">
            <ActionButton
              label={selectedRuleId ? "Save Changes to Selected Rule" : "Create Rule"}
              onPress={() => saveRuleMut.mutate(false)}
              loading={saveRuleMut.isPending}
            />
            {selectedRuleId && (
              <ActionButton
                variant="secondary"
                label="+ Save as New Rule Profile"
                onPress={() => saveRuleMut.mutate(true)}
                loading={saveRuleMut.isPending}
              />
            )}
          </View>

          {revisions.length > 0 && (
            <View className="border-t border-slate-200/70 pt-4 gap-2">
              <Text className="text-xs font-bold uppercase tracking-wider text-[#00A878]">
                Change-Reason History ({revisions.length})
              </Text>
              {revisions.slice(0, 6).map((rev) => (
                <View
                  key={rev.id}
                  className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 py-2 gap-2"
                >
                  <Text className="text-xs font-semibold text-[#0F172A] flex-1">
                    {rev.reason}
                  </Text>
                  <Text className="text-[10px] text-[#64748B] tabular-nums">
                    {new Date(rev.created_at).toLocaleString()}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </SectionCard>

      {/* Scoring Criteria per Item */}
      <SectionCard
        title="Judge Scoring Criteria"
        subtitle="Criteria displayed on Judge scorecards & printed Evaluation Sheets"
      >
        {items.length > 0 && (
          <View className="gap-3">
            <ChipSelect
              label="Select Item for Criteria"
              value={activeItemId}
              onChange={setSelectedItemForCriteria}
              options={items.map((i) => ({
                value: i.id,
                label: `${i.code} ${i.name}`,
              }))}
            />

            <View className="flex-row flex-wrap gap-3 items-end">
              <FieldInput
                label="Criterion Label"
                value={critLabel}
                onChangeText={setCritLabel}
                placeholder="Pronunciation & Tajweed"
              />
              <FieldInput
                label="Max Marks"
                value={critMax}
                onChangeText={setCritMax}
                keyboardType="numeric"
              />
              <ActionButton
                label="Add Criterion"
                onPress={() => addCriterionMut.mutate()}
                loading={addCriterionMut.isPending}
              />
            </View>

            <View className="gap-2">
              {criteria.length === 0 ? (
                <Text className="text-xs text-[#64748B]">
                  No criteria yet for this item (judges default to 0–100 total score).
                </Text>
              ) : (
                criteria.map((c) => (
                  <View
                    key={c.id}
                    className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 py-2"
                  >
                    <Text className="text-xs font-bold text-[#0F172A]">
                      {c.sort_order}. {c.label} (Max {c.max_marks})
                    </Text>
                    <ActionButton
                      small
                      variant="danger"
                      label="Remove"
                      onPress={() => delCriterionMut.mutate(c.id)}
                    />
                  </View>
                ))
              )}
            </View>
          </View>
        )}
      </SectionCard>
    </View>
  );
}
