import React, { useMemo, useState } from "react";
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  Images,
  Printer,
  Trophy,
  X,
} from "@/components/ui/Icons";
import { useHomeData } from "@/components/home/HomeDataContext";
import { downloadCsvFile, extractFirstUrl } from "@/lib/csvExport";
import { navigateWithCurtain } from "@/lib/curtain";
import type { GalleryItem } from "@/types/database";

/**
 * File-Share Downloads, Live Announcements, and Media Gallery (#downloads-section & #gallery-section).
 */
export const DownloadsGallerySection = React.memo(
  function DownloadsGallerySection() {
    const router = useRouter();
    const {
      categories,
      items,
      schedules,
      leaderboard,
      gallery,
      notifications,
      showDownloads,
      showGallery,
    } = useHomeData();

    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

    const catMap = useMemo(() => {
      const m = new Map<string, string>();
      categories.forEach((c) => m.set(c.id, c.name));
      return m;
    }, [categories]);

    const brochureFiles = useMemo(
      () =>
        gallery.filter(
          (g) => (g.day_label ?? "").trim().toLowerCase() === "downloads"
        ),
      [gallery]
    );

    const photoGallery = useMemo(
      () =>
        gallery
          .filter(
            (g) => (g.day_label ?? "").trim().toLowerCase() !== "downloads"
          )
          .slice(0, 6),
      [gallery]
    );

    const activeLightboxItem: GalleryItem | null =
      lightboxIdx !== null ? photoGallery[lightboxIdx] ?? null : null;

    const handleDownloadProgramsCsv = () => {
      downloadCsvFile(
        "alif-2k26-programs-list.csv",
        [
          "Code",
          "Program Name",
          "Category",
          "Type",
          "Format",
          "Max Participants",
        ],
        items.map((it) => [
          it.code,
          it.name,
          catMap.get(it.category_id) ?? "General",
          it.item_type === "stage" ? "Stage" : "Off-Stage",
          it.is_group ? "Group" : "Individual",
          it.max_participants,
        ])
      );
    };

    const handleDownloadScheduleCsv = () => {
      downloadCsvFile(
        "alif-2k26-master-schedule.csv",
        [
          "Day",
          "Start Time",
          "End Time",
          "Stage",
          "Program",
          "Category",
          "Status",
        ],
        schedules.map((sc) => [
          sc.day_label,
          new Date(sc.start_time).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          new Date(sc.end_time).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          sc.stage_name,
          sc.item_name,
          sc.category_name,
          sc.status.toUpperCase(),
        ])
      );
    };

    const handleDownloadStandingsCsv = () => {
      downloadCsvFile(
        "alif-2k26-team-standings.csv",
        ["Rank", "Team", "Code", "1st", "2nd", "3rd", "Total Points"],
        leaderboard.map((t, i) => [
          i + 1,
          t.team_name,
          t.team_code,
          t.first_count,
          t.second_count,
          t.third_count,
          t.total_points,
        ])
      );
    };

    if (!showDownloads && !showGallery && notifications.length === 0) {
      return null;
    }

    return (
      <>
        <View
          nativeID="downloads-section"
          className="fest-glass-section reveal-on-scroll mx-auto"
          style={
            Platform.OS === "web"
              ? ({
                  width: "min(92%, 1160px)",
                  marginBottom: 32,
                  padding: "clamp(20px, 3.5vw, 34px)",
                  borderRadius: 30,
                } as unknown as ViewStyle)
              : {
                  width: "92%",
                  maxWidth: 1160,
                  marginBottom: 32,
                  padding: 20,
                  borderRadius: 30,
                }
          }
        >
          {showDownloads && (
            <View className="gap-4">
              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <View>
                  <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF5500]">
                    • OFFICIAL DOCUMENTS &amp; EXPORTS
                  </Text>
                  <Text
                    className="mt-0.5 font-extrabold tracking-tight text-[#0F172A]"
                    style={
                      Platform.OS === "web"
                        ? ({
                            fontSize: "clamp(1.35rem, 2.8vw, 1.9rem)",
                            fontWeight: "800",
                          } as unknown as TextStyle)
                        : { fontSize: 24, fontWeight: "800" }
                    }
                  >
                    Downloads &amp; Circulars
                  </Text>
                </View>

                <Pressable
                  onPress={() =>
                    navigateWithCurtain(router, "/downloads", "Downloads")
                  }
                  className="flex-row items-center gap-1.5 rounded-2xl bg-[#FF5500]/12 px-4 py-2"
                >
                  <FolderDown size={14} color="#FF5500" />
                  <Text className="text-xs font-extrabold text-[#FF5500]">
                    Downloads Hub
                  </Text>
                  <ArrowRight size={14} color="#FF5500" />
                </Pressable>
              </View>

              {/* File-Share Cards Grid (height: 76px; border-radius: 22px) */}
              <View
                style={
                  Platform.OS === "web"
                    ? ({
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(290px, 1fr))",
                        gap: 14,
                      } as unknown as ViewStyle)
                    : { gap: 12 }
                }
              >
                {/* Card 1: Programs CSV */}
                <Pressable
                  onPress={handleDownloadProgramsCsv}
                  className="fest-squircle-card flex-row items-center"
                  style={{
                    height: 76,
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    borderRadius: 22,
                    backgroundColor: "#FFFFFF",
                    gap: 14,
                  }}
                >
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      backgroundColor: "#0038FF",
                    }}
                  >
                    <BookOpen size={22} color="#FFFFFF" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      className="text-[15px] font-bold text-[#0F172A]"
                      numberOfLines={1}
                    >
                      Programs Directory
                    </Text>
                    <Text className="text-xs font-semibold text-[#64748B]">
                      CSV • {items.length} Events
                    </Text>
                  </View>
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 14,
                      backgroundColor: "#F1F5F9",
                    }}
                  >
                    <Download size={17} color="#0038FF" />
                  </View>
                </Pressable>

                {/* Card 2: Master Schedule CSV */}
                <Pressable
                  onPress={handleDownloadScheduleCsv}
                  className="fest-squircle-card flex-row items-center"
                  style={{
                    height: 76,
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    borderRadius: 22,
                    backgroundColor: "#FFFFFF",
                    gap: 14,
                  }}
                >
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      backgroundColor: "#00A878",
                    }}
                  >
                    <Calendar size={22} color="#FFFFFF" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      className="text-[15px] font-bold text-[#0F172A]"
                      numberOfLines={1}
                    >
                      Master Schedule Sheet
                    </Text>
                    <Text className="text-xs font-semibold text-[#64748B]">
                      CSV • {schedules.length} Stage Slots
                    </Text>
                  </View>
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 14,
                      backgroundColor: "#F1F5F9",
                    }}
                  >
                    <Download size={17} color="#0038FF" />
                  </View>
                </Pressable>

                {/* Card 3: Team Standings CSV */}
                <Pressable
                  onPress={handleDownloadStandingsCsv}
                  className="fest-squircle-card flex-row items-center"
                  style={{
                    height: 76,
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    borderRadius: 22,
                    backgroundColor: "#FFFFFF",
                    gap: 14,
                  }}
                >
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      backgroundColor: "#FF5500",
                    }}
                  >
                    <Trophy size={22} color="#FFFFFF" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      className="text-[15px] font-bold text-[#0F172A]"
                      numberOfLines={1}
                    >
                      Team Standings Tally
                    </Text>
                    <Text className="text-xs font-semibold text-[#64748B]">
                      CSV • {leaderboard.length} Houses
                    </Text>
                  </View>
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 14,
                      backgroundColor: "#F1F5F9",
                    }}
                  >
                    <Download size={17} color="#0038FF" />
                  </View>
                </Pressable>

                {/* Card 4: Printable PDF Center */}
                <Pressable
                  onPress={() =>
                    navigateWithCurtain(router, "/downloads", "Downloads")
                  }
                  className="fest-squircle-card flex-row items-center"
                  style={{
                    height: 76,
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    borderRadius: 22,
                    backgroundColor: "#FFFFFF",
                    gap: 14,
                  }}
                >
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      backgroundColor: "#E6007E",
                    }}
                  >
                    <Printer size={22} color="#FFFFFF" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      className="text-[15px] font-bold text-[#0F172A]"
                      numberOfLines={1}
                    >
                      Printable Schedules &amp; PDF
                    </Text>
                    <Text className="text-xs font-semibold text-[#64748B]">
                      A4 Print • Brochures &amp; Lists
                    </Text>
                  </View>
                  <View
                    className="items-center justify-center shrink-0"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 14,
                      backgroundColor: "#F1F5F9",
                    }}
                  >
                    <ExternalLink size={16} color="#0038FF" />
                  </View>
                </Pressable>

                {/* Uploaded Brochures (day_label === 'downloads') */}
                {brochureFiles.map((file, idx) => {
                  const colors = ["#0038FF", "#E6007E", "#FF5500", "#00A878"];
                  const bg = colors[idx % colors.length];
                  return (
                    <Pressable
                      key={file.id}
                      onPress={() =>
                        Linking.openURL(file.public_url).catch(() => {})
                      }
                      className="fest-squircle-card flex-row items-center"
                      style={{
                        height: 76,
                        paddingHorizontal: 18,
                        paddingVertical: 14,
                        borderRadius: 22,
                        backgroundColor: "#FFFFFF",
                        gap: 14,
                      }}
                    >
                      <View
                        className="items-center justify-center shrink-0"
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 16,
                          backgroundColor: bg,
                        }}
                      >
                        <FileText size={22} color="#FFFFFF" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <Text
                          className="text-[15px] font-bold text-[#0F172A]"
                          numberOfLines={1}
                        >
                          {file.title}
                        </Text>
                        <Text className="text-xs font-semibold text-[#64748B]">
                          Document • Official Upload
                        </Text>
                      </View>
                      <View
                        className="items-center justify-center shrink-0"
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 14,
                          backgroundColor: "#F1F5F9",
                        }}
                      >
                        <Download size={17} color="#0038FF" />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Live Announcements & Circulars */}
          {notifications.length > 0 && (
            <View className="mt-7 pt-6 border-t border-slate-200/70 gap-3">
              <View className="flex-row items-center gap-2">
                <Bell size={15} color="#E6007E" />
                <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#E6007E]">
                  Live Announcements &amp; Circulars
                </Text>
              </View>
              <View className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {notifications.slice(0, 4).map((n) => {
                  const link = extractFirstUrl(n.body);
                  const isUrgent = n.priority === "urgent";
                  return (
                    <View
                      key={n.id}
                      className={`rounded-[22px] p-4 bg-white border ${
                        isUrgent
                          ? "border-[#E6007E]/35"
                          : "border-slate-200/80"
                      } shadow-sm gap-1.5`}
                    >
                      <View className="flex-row items-center justify-between gap-2">
                        <Text className="text-sm font-extrabold text-[#0F172A] flex-1">
                          {n.title}
                        </Text>
                        <View
                          className="rounded-full px-2.5 py-0.5"
                          style={{
                            backgroundColor: isUrgent
                              ? "rgba(230, 0, 126, 0.12)"
                              : "rgba(0, 168, 120, 0.12)",
                          }}
                        >
                          <Text
                            className="text-[10px] font-extrabold uppercase"
                            style={{
                              color: isUrgent ? "#E6007E" : "#00A878",
                            }}
                          >
                            {n.priority}
                          </Text>
                        </View>
                      </View>
                      <Text className="text-xs leading-5 text-[#475569]">
                        {n.body}
                      </Text>
                      {link && (
                        <Pressable
                          onPress={() => Linking.openURL(link).catch(() => {})}
                          className="mt-1 self-start flex-row items-center gap-1 rounded-xl bg-[#0038FF]/10 px-3 py-1"
                        >
                          <ExternalLink size={11} color="#0038FF" />
                          <Text className="text-[11px] font-bold text-[#0038FF]">
                            Open Link
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Media Gallery / Highlights Grid (#gallery-section) */}
          {showGallery && (
            <View
              nativeID="gallery-section"
              className="mt-7 pt-6 border-t border-slate-200/70 gap-4"
            >
              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <View>
                  <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#00A878]">
                    • CAMPUS MOMENTS &amp; HIGHLIGHTS
                  </Text>
                  <Text className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                    Media Gallery
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    navigateWithCurtain(router, "/gallery", "Gallery")
                  }
                  className="flex-row items-center gap-1.5 rounded-2xl bg-[#00A878]/12 px-4 py-2"
                >
                  <Images size={14} color="#00A878" />
                  <Text className="text-xs font-extrabold text-[#00A878]">
                    Full Gallery
                  </Text>
                  <ArrowRight size={14} color="#00A878" />
                </Pressable>
              </View>

              {photoGallery.length > 0 ? (
                <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {photoGallery.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      onPress={() => setLightboxIdx(idx)}
                      className="fest-squircle-card overflow-hidden bg-white"
                      style={{ borderRadius: 22 }}
                    >
                      <View
                        className="w-full bg-slate-100 overflow-hidden"
                        style={{ aspectRatio: 16 / 10 }}
                      >
                        {Platform.OS === "web" ? (
                          <img
                            src={item.thumbnail_url || item.public_url}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                            }}
                          />
                        ) : (
                          <Image
                            source={{
                              uri: item.thumbnail_url || item.public_url,
                            }}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        )}
                      </View>
                      <View className="p-3.5">
                        {item.day_label && (
                          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#E6007E]">
                            • {item.day_label}
                          </Text>
                        )}
                        <Text
                          className="mt-0.5 text-sm font-bold text-[#0F172A]"
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                /* Clean SVG-illustrated festival highlight placeholders when DB gallery is empty */
                <View className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    {
                      title: "Main Stage Oratory & Burda",
                      tag: "Stage Highlights",
                      from: "#0038FF",
                      to: "#00A878",
                    },
                    {
                      title: "Arabic Calligraphy & Literary Arts",
                      tag: "Off-Stage Craft",
                      from: "#E6007E",
                      to: "#FF5500",
                    },
                    {
                      title: "Grand Finale & House Championship",
                      tag: "Campus Moments",
                      from: "#FF5500",
                      to: "#FFD100",
                    },
                  ].map((card, cIdx) => (
                    <Pressable
                      key={card.title}
                      onPress={() =>
                        navigateWithCurtain(router, "/gallery", "Gallery")
                      }
                      className="fest-squircle-card overflow-hidden bg-white"
                      style={{ borderRadius: 22 }}
                    >
                      <View
                        className="w-full items-center justify-center relative overflow-hidden"
                        style={{ aspectRatio: 16 / 10 }}
                      >
                        <Svg
                          width="100%"
                          height="100%"
                          viewBox="0 0 320 200"
                          style={{ position: "absolute", inset: 0 }}
                        >
                          <Defs>
                            <LinearGradient
                              id={`galGrad-${cIdx}`}
                              x1="0%"
                              y1="0%"
                              x2="100%"
                              y2="100%"
                            >
                              <Stop offset="0%" stopColor={card.from} />
                              <Stop offset="100%" stopColor={card.to} />
                            </LinearGradient>
                          </Defs>
                          <Path
                            d="M0 0 H320 V200 H0 Z"
                            fill={`url(#galGrad-${cIdx})`}
                          />
                          <Path
                            d="M0 155 Q90 110 170 148 T320 120 L320 200 L0 200 Z"
                            fill="rgba(255,255,255,0.22)"
                          />
                        </Svg>
                        <View className="rounded-2xl bg-white/92 px-3.5 py-2 shadow-sm">
                          <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#0038FF]">
                            {card.tag}
                          </Text>
                        </View>
                      </View>
                      <View className="p-3.5">
                        <Text className="text-sm font-extrabold text-[#0F172A]">
                          {card.title}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {/* Lightbox Modal for Gallery */}
        <Modal
          visible={activeLightboxItem !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLightboxIdx(null)}
        >
          <View
            className="flex-1 items-center justify-center px-4"
            style={
              Platform.OS === "web"
                ? ({
                    backgroundColor: "rgba(241, 245, 249, 0.80)",
                    backdropFilter: "blur(14px)",
                  } as unknown as ViewStyle)
                : { backgroundColor: "rgba(241, 245, 249, 0.92)" }
            }
          >
            <View className="w-full max-w-3xl rounded-[30px] border border-white bg-white/95 p-5 shadow-2xl items-center hero-enter">
              <Pressable
                onPress={() => setLightboxIdx(null)}
                accessibilityLabel="Close"
                className="self-end rounded-xl border border-slate-200 bg-[#F8FAFC] p-2 mb-3"
              >
                <X size={20} color="#0F172A" />
              </Pressable>

              {activeLightboxItem && (
                <>
                  <Image
                    source={{ uri: activeLightboxItem.public_url }}
                    className="h-80 md:h-[440px] w-full rounded-2xl bg-slate-100"
                    resizeMode="contain"
                  />
                  <Text className="mt-4 text-center text-base font-extrabold text-[#0F172A]">
                    {activeLightboxItem.title}
                  </Text>
                  <View className="mt-4 flex-row gap-4">
                    <Pressable
                      onPress={() =>
                        setLightboxIdx((prev) =>
                          prev !== null
                            ? (prev - 1 + photoGallery.length) %
                              photoGallery.length
                            : 0
                        )
                      }
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <ChevronLeft size={20} color="#0038FF" />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setLightboxIdx((prev) =>
                          prev !== null ? (prev + 1) % photoGallery.length : 0
                        )
                      }
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <ChevronRight size={20} color="#0038FF" />
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>
      </>
    );
  }
);
