import React, { useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Terminal } from "@/components/ui/Icons";
import {
  JsonTerminalLog,
  runAdminJsonCommand,
} from "@/lib/adminJsonRunner";

const SNIPPETS: Array<{ label: string; json: string }> = [
  {
    label: "+ Add Results",
    json: JSON.stringify(
      {
        results: [
          {
            item: "Speech English",
            category: "Junior",
            winners: [
              {
                position: 1,
                name: "Sayyid Sahal",
                chest_no: "101",
                team: "AL-QALAM",
                grade: "A",
                marks: 94,
                points: 10,
              },
              {
                position: 2,
                name: "Ahmad Rashid",
                chest_no: "204",
                team: "AL-BAYAN",
                grade: "A",
                marks: 89,
                points: 8,
              },
            ],
          },
        ],
      },
      null,
      2
    ),
  },
  {
    label: "+ Add Candidates",
    json: JSON.stringify(
      {
        candidates: [
          {
            full_name: "Sayyid Sahal",
            chest_no: "101",
            team: "AL-QALAM",
            category: "Junior",
          },
          {
            full_name: "Muhammad Anas",
            chest_no: "202",
            team: "AL-BAYAN",
            category: "Senior",
          },
        ],
      },
      null,
      2
    ),
  },
  {
    label: "+ Add Schedule",
    json: JSON.stringify(
      {
        schedules: [
          {
            program: "Speech English",
            category: "Junior",
            stage: "MAIN STAGE",
            starts_at: "2026-12-20T10:00:00+05:30",
            status: "upcoming",
          },
        ],
      },
      null,
      2
    ),
  },
  {
    label: "+ Add Admins/Users",
    json: JSON.stringify(
      {
        users: [
          {
            full_name: "New Festival Admin",
            email: "admin2@campus.edu",
            password: "msa2026",
            role: "festival_admin",
            team: null,
          },
        ],
      },
      null,
      2
    ),
  },
  {
    label: "+ Full Festival Bundle",
    json: JSON.stringify(
      {
        teams: [{ name: "AL-QALAM", color: "#0038FF" }],
        categories: ["Sub-Junior", "Junior", "Senior", "General"],
        stages: ["MAIN STAGE", "SECOND STAGE"],
        candidates: [
          {
            full_name: "Sayyid Sahal",
            chest_no: "101",
            team: "AL-QALAM",
            category: "Junior",
          },
        ],
        items: [{ name: "Speech English", category: "Junior", code: "01" }],
        schedules: [
          {
            program: "Speech English",
            stage: "MAIN STAGE",
            starts_at: "2026-12-20T10:00:00+05:30",
            status: "upcoming",
          },
        ],
        results: [
          {
            item: "Speech English",
            category: "Junior",
            winners: [
              {
                position: 1,
                name: "Sayyid Sahal",
                chest_no: "101",
                team: "AL-QALAM",
                grade: "A",
                points: 10,
              },
            ],
          },
        ],
      },
      null,
      2
    ),
  },
];

export function AdminJsonTerminalTab({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [rawJson, setRawJson] = useState(SNIPPETS[0].json);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<JsonTerminalLog[]>([
    {
      id: "init-1",
      timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
      level: "info",
      message: "> JSON Terminal ready. Paste JSON or load a snippet and run.",
    },
  ]);
  const consoleRef = useRef<ScrollView | null>(null);

  const appendLog = (entry: JsonTerminalLog) => {
    setLogs((prev) => [...prev, entry]);
    setTimeout(() => consoleRef.current?.scrollToEnd({ animated: true }), 40);
  };

  const handleFormat = () => {
    try {
      const formatted = JSON.stringify(JSON.parse(rawJson), null, 2);
      setRawJson(formatted);
      appendLog({
        id: `${Date.now()}-fmt`,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
        level: "info",
        message: "> Formatted JSON payload cleanly.",
      });
    } catch (err) {
      appendLog({
        id: `${Date.now()}-fmterr`,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
        level: "error",
        message: `✗ Format failed: ${
          err instanceof Error ? err.message : "Invalid JSON"
        }`,
      });
    }
  };

  const handleRun = async () => {
    if (running) return;
    if (!rawJson.trim()) {
      appendLog({
        id: `${Date.now()}-empty`,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
        level: "error",
        message: "✗ Terminal editor is empty.",
      });
      return;
    }

    setRunning(true);
    try {
      await runAdminJsonCommand(rawJson, festivalId, appendLog);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["public-teams"] }),
        queryClient.invalidateQueries({ queryKey: ["public-categories"] }),
        queryClient.invalidateQueries({ queryKey: ["public-stages"] }),
        queryClient.invalidateQueries({ queryKey: ["public-items"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-candidates"] }),
        queryClient.invalidateQueries({ queryKey: ["public-candidates"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-schedules"] }),
        queryClient.invalidateQueries({ queryKey: ["public-schedule"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-results"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-result-entries"] }),
        queryClient.invalidateQueries({ queryKey: ["public-results"] }),
        queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] }),
        queryClient.invalidateQueries({ queryKey: ["public-festival"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-profiles"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-team-leaders"] }),
      ]);
    } catch (err) {
      appendLog({
        id: `${Date.now()}-runerr`,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
        level: "error",
        message: `✗ Execution aborted: ${
          err instanceof Error ? err.message : String(err)
        }`,
      });
    } finally {
      setRunning(false);
    }
  };

  const webKeyProps =
    Platform.OS === "web"
      ? ({
          onKeyDown: (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              void handleRun();
            }
          },
        } as Record<string, unknown>)
      : {};

  return (
    <View
      className="fest-glass-section rounded-[28px] p-4 sm:p-6 gap-4"
    >
      {/* Terminal Header */}
      <View className="flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
        <View className="flex-row items-center gap-2.5">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#00A878]/15 border border-[#00A878]/30">
            <Terminal size={18} color="#00A878" />
          </View>
          <View>
            <Text className="text-base font-black text-[#0F172A]">
              JSON Command Terminal
            </Text>
            <Text className="text-xs text-[#475569]">
              Bulk upsert teams, categories, stages, candidates, items, schedules, results &amp; users
            </Text>
          </View>
        </View>
        <Text className="text-[11px] font-mono text-[#0038FF] font-bold">
          Ctrl+Enter / Cmd+Enter to execute
        </Text>
      </View>

      {/* Snippet Toolbar */}
      <View className="flex-row flex-wrap items-center gap-2">
        {SNIPPETS.map((s) => (
          <Pressable
            key={s.label}
            onPress={() => setRawJson(s.json)}
            className="rounded-xl border border-[#0038FF]/20 bg-white px-3 py-1.5 shadow-sm"
          >
            <Text className="text-xs font-bold text-[#0038FF]">{s.label}</Text>
          </Pressable>
        ))}
        <View className="flex-1" />
        <Pressable
          onPress={handleFormat}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5"
        >
          <Text className="text-xs font-bold text-[#334155]">Format JSON</Text>
        </Pressable>
        <Pressable
          onPress={() => setRawJson("")}
          className="rounded-xl border border-[#E6007E]/30 bg-[#E6007E]/10 px-3 py-1.5"
        >
          <Text className="text-xs font-bold text-[#E6007E]">Clear</Text>
        </Pressable>
      </View>

      {/* Light Monospace Editor */}
      <View className="rounded-2xl border border-[#0038FF]/18 bg-white p-3.5 shadow-inner">
        <TextInput
          value={rawJson}
          onChangeText={setRawJson}
          multiline
          textAlignVertical="top"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder='{ "results": [ ... ] }'
          placeholderTextColor="#94A3B8"
          style={{
            minHeight: 280,
            fontFamily: Platform.OS === "web" ? "monospace" : undefined,
          }}
          className="w-full text-xs leading-5 text-[#0F172A] outline-none"
          {...webKeyProps}
        />
      </View>

      {/* Execute Row */}
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Text className="text-[11px] font-semibold text-[#64748B]">
          Supported root keys: teams, categories, stages, candidates, items, schedules, results, users
        </Text>
        <Pressable
          onPress={handleRun}
          disabled={running}
          className={`rounded-2xl px-5 py-2.5 shadow-sm ${
            running ? "bg-[#00A878]/70 opacity-75" : "bg-[#00A878]"
          }`}
        >
          <Text className="text-xs font-extrabold text-white">
            {running ? "Executing JSON Command..." : "▶ Run JSON Command"}
          </Text>
        </Pressable>
      </View>

      {/* Live Output Console */}
      <View className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 gap-1.5">
        <View className="flex-row items-center justify-between border-b border-slate-200 pb-1.5">
          <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569]">
            Terminal Output Console
          </Text>
          <Pressable onPress={() => setLogs([])}>
            <Text className="text-[11px] font-bold text-[#E6007E]">
              Clear Console
            </Text>
          </Pressable>
        </View>
        <ScrollView ref={consoleRef} style={{ maxHeight: 200 }}>
          <View className="gap-1 py-1">
            {logs.map((entry) => (
              <Text
                key={entry.id}
                style={{
                  fontFamily: Platform.OS === "web" ? "monospace" : undefined,
                }}
                className={`text-xs leading-5 ${
                  entry.level === "error"
                    ? "text-[#E6007E] font-bold"
                    : entry.level === "success"
                    ? "text-[#00A878] font-bold"
                    : "text-[#334155]"
                }`}
              >
                [{entry.timestamp}] {entry.message}
              </Text>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
