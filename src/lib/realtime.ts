import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

let nextChannelInstanceId = 1;

/**
 * Subscribes to Supabase Postgres Changes on one or more public tables,
 * debouncing burst events (250ms) and isolating each mount's channel instance
 * so React StrictMode double-mounts never reuse an already-subscribed channel.
 */
export function useSupabaseRealtime(
  channelKey: string,
  tables: string[],
  onChange: () => void,
  enabled = true
): void {
  const tableKey = tables.join(",");
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!enabled || tables.length === 0) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const triggerDebounced = () => {
      if (cancelled) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!cancelled) onChangeRef.current();
      }, 250);
    };

    const instanceChannelName = `${channelKey}-${nextChannelInstanceId++}`;
    const channel = supabase.channel(instanceChannelName);
    tables.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        triggerDebounced
      );
    });

    channel.subscribe();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelKey, tableKey, enabled]);
}
