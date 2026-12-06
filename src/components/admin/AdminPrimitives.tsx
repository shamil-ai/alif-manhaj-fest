import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Search, X } from "@/components/ui/Icons";

export function SectionCard({
  title,
  subtitle,
  right,
  children,
  hideOnPrint = false,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  hideOnPrint?: boolean;
}) {
  return (
    <View
      className={`fest-glass-section rounded-[28px] p-5 md:p-6 ${
        hideOnPrint ? "print:hidden" : ""
      }`}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-2 mb-4">
        <View className="flex-1 min-w-[180px]">
          <Text className="text-lg font-black text-[#0F172A]">{title}</Text>
          {subtitle ? (
            <Text className="text-xs text-[#475569] mt-0.5">{subtitle}</Text>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

export function FieldInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "email-address" | "phone-pad";
  multiline?: boolean;
  editable?: boolean;
}) {
  return (
    <View className="flex-1 min-w-[160px]">
      <Text className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        multiline={multiline}
        editable={editable}
        className={`rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none ${
          !editable ? "opacity-55" : ""
        }`}
      />
    </View>
  );
}

export function ChipSelect<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View>
      <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
        {label}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              className={`rounded-2xl px-3.5 py-1.5 border ${
                active
                  ? "bg-[#0038FF] border-[#0038FF]"
                  : "bg-white border-slate-200"
              }`}
            >
              <Text
                className={`text-xs font-extrabold ${
                  active ? "text-white" : "text-[#334155]"
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
  small = false,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "amber" | "danger" | "outline";
  small?: boolean;
}) {
  const styles = {
    primary: "bg-[#00A878] border-[#00A878]",
    secondary: "bg-[#0038FF] border-[#0038FF]",
    amber: "bg-[#FFD100] border-[#FFD100]",
    danger: "bg-[#E6007E] border-[#E6007E]",
    outline: "bg-white border-slate-200",
  }[variant];

  const textStyles = {
    primary: "text-white",
    secondary: "text-white",
    amber: "text-[#0038FF]",
    danger: "text-white",
    outline: "text-[#0F172A]",
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={Boolean(loading || disabled)}
      className={`items-center justify-center rounded-xl border ${styles} ${
        small ? "px-3 py-1.5" : "px-4 py-2.5"
      } ${disabled ? "opacity-45" : ""}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "amber" || variant === "outline" ? "#0038FF" : "#FFFFFF"}
        />
      ) : (
        <Text className={`text-xs font-extrabold ${textStyles}`}>{label}</Text>
      )}
    </Pressable>
  );
}

export function FeedbackBanner({
  error,
  success,
}: {
  error?: string | null;
  success?: string | null;
}) {
  if (!error && !success) return null;
  return (
    <View
      className={`rounded-2xl border p-3.5 mb-2 print:hidden ${
        error
          ? "bg-[#E6007E]/10 border-[#E6007E]/35"
          : "bg-[#00A878]/12 border-[#00A878]/35"
      }`}
    >
      <Text
        className={`text-xs font-bold ${
          error ? "text-[#E6007E]" : "text-[#00A878]"
        }`}
      >
        {error || success}
      </Text>
    </View>
  );
}

export function AdminSearchBar({
  value,
  onChangeText,
  placeholder = "Search...",
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View className="flex-row items-center gap-2 rounded-2xl border border-[#0038FF]/18 bg-white px-3.5 py-2.5">
      <Search size={15} color="#0038FF" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        className="flex-1 text-xs sm:text-sm font-medium text-[#0F172A] outline-none"
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText("")}>
          <X size={14} color="#64748B" />
        </Pressable>
      )}
    </View>
  );
}

export function usePagination<T>(items: T[], pageSize = 25) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pagedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  return { page, setPage, totalPages, pagedItems, totalCount: items.length };
}

export function PaginationBar({
  page,
  totalPages,
  totalCount,
  pageSize = 25,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize?: number;
  onPageChange: (next: number) => void;
}) {
  if (totalCount <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalCount, page * pageSize);

  return (
    <View className="mt-4 flex-row flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 print:hidden">
      <Text className="text-[11px] font-semibold text-[#475569] tabular-nums">
        Showing {from}–{to} of {totalCount} (Page {page} of {totalPages})
      </Text>
      <View className="flex-row items-center gap-2">
        <ActionButton
          small
          variant="outline"
          label="← Prev"
          disabled={page <= 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
        />
        <ActionButton
          small
          variant="outline"
          label="Next →"
          disabled={page >= totalPages}
          onPress={() => onPageChange(Math.min(totalPages, page + 1))}
        />
      </View>
    </View>
  );
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function triggerWebPrint() {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.print();
  }
}
