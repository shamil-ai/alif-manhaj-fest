import React from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Download, X } from "@/components/ui/Icons";
import type { PosterTemplateId } from "@/lib/resultCardExporter";
import { PublicResultRow } from "@/types/database";

export interface GroupedResultCard {
  result_id: string;
  item_id: string;
  item_name: string;
  item_code: string;
  category_id: string;
  category_name: string;
  published_at: string;
  winners: PublicResultRow[];
}

export const POSTER_TEMPLATE_OPTIONS: Array<{
  id: PosterTemplateId;
  label: string;
  subtitle: string;
  thumbUri: string;
}> = [
  {
    id: "template-1",
    label: "Style 1",
    subtitle: "Stone Square",
    thumbUri: "/poster-templates/thumb-1.webp",
  },
  {
    id: "template-2",
    label: "Style 2",
    subtitle: "Clock Circle",
    thumbUri: "/poster-templates/thumb-2.webp",
  },
  {
    id: "template-3",
    label: "Style 3",
    subtitle: "Gold Chain",
    thumbUri: "/poster-templates/thumb-3.webp",
  },
  {
    id: "template-4",
    label: "Style 4",
    subtitle: "Red Window",
    thumbUri: "/poster-templates/thumb-4.webp",
  },
  {
    id: "template-5",
    label: "Style 5",
    subtitle: "Torn Paper",
    thumbUri: "/poster-templates/thumb-5.webp",
  },
  {
    id: "template-6",
    label: "Style 6",
    subtitle: "Book Ribbon",
    thumbUri: "/poster-templates/thumb-6.webp",
  },
];

export const ResultPosterModal = React.memo(function ResultPosterModal({
  previewCard,
  selectedTemplate,
  previewLoading,
  previewUri,
  exportingPoster,
  onSelectTemplate,
  onDownload,
  onClose,
}: {
  previewCard: GroupedResultCard | null;
  selectedTemplate: PosterTemplateId;
  previewLoading: boolean;
  previewUri: string | null;
  exportingPoster: boolean;
  onSelectTemplate: (card: GroupedResultCard, tplId: PosterTemplateId) => void;
  onDownload: (card: GroupedResultCard, tplId: PosterTemplateId) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={previewCard !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        className="flex-1 items-center justify-center px-4 py-6"
        style={
          Platform.OS === "web"
            ? ({
                backgroundColor: "rgba(241, 245, 249, 0.72)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              } as unknown as ViewStyle)
            : { backgroundColor: "rgba(241, 245, 249, 0.88)" }
        }
      >
        <View
          className="w-full max-w-xl rounded-[30px] border border-white bg-white/95 p-4 sm:p-6 shadow-2xl hero-enter"
          style={
            Platform.OS === "web"
              ? ({
                  boxShadow: "0 24px 60px rgba(0, 56, 255, 0.16)",
                } as unknown as ViewStyle)
              : undefined
          }
        >
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1 pr-2">
              <Text className="text-sm sm:text-base font-black text-[#0F172A]">
                1080×1350 Result Poster •{" "}
                {POSTER_TEMPLATE_OPTIONS.find((o) => o.id === selectedTemplate)
                  ?.label ?? "Style 1"}
              </Text>
              <Text className="text-xs font-semibold text-[#0038FF]">
                {previewCard?.item_name} ({previewCard?.category_name})
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close"
              className="h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-[#E6007E]/10"
            >
              <X size={18} color="#0F172A" />
            </Pressable>
          </View>

          <View className="w-full items-center justify-center rounded-[22px] bg-[#F8FAFC] border border-[#0038FF]/10 overflow-hidden min-h-[300px] p-2">
            {previewLoading ? (
              <View className="py-20 items-center gap-2.5">
                <ActivityIndicator size="large" color="#0038FF" />
                <Text className="text-xs font-bold text-[#0038FF]">
                  Rendering 1080×1350 poster...
                </Text>
              </View>
            ) : previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={{ width: "100%", maxWidth: 380, aspectRatio: 4 / 5, borderRadius: 16 }}
                resizeMode="contain"
              />
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 12 }}
          >
            {POSTER_TEMPLATE_OPTIONS.map((opt) => {
              const active = selectedTemplate === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() =>
                    previewCard && onSelectTemplate(previewCard, opt.id)
                  }
                  className={`items-center rounded-2xl p-1.5 border ${
                    active
                      ? "bg-[#0038FF]/10 border-[#0038FF]"
                      : "bg-[#F8FAFC] border-slate-200"
                  }`}
                >
                  <Image
                    source={{ uri: opt.thumbUri }}
                    style={{ width: 46, height: 58, borderRadius: 10 }}
                    resizeMode="cover"
                  />
                  <Text
                    className={`mt-1 text-[10px] font-extrabold ${
                      active ? "text-[#0038FF]" : "text-[#334155]"
                    }`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() =>
              previewCard && onDownload(previewCard, selectedTemplate)
            }
            disabled={exportingPoster || previewLoading || !previewCard}
            className="flex-row items-center justify-center gap-2 rounded-[18px] py-3.5 shadow-md active:scale-[0.985]"
            style={
              Platform.OS === "web"
                ? ({
                    backgroundImage:
                      "linear-gradient(135deg, #0038FF 0%, #0055FF 100%)",
                    boxShadow: "0 10px 24px rgba(0, 56, 255, 0.25)",
                  } as unknown as ViewStyle)
                : { backgroundColor: "#0038FF" }
            }
          >
            {exportingPoster ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Download size={16} color="#FFFFFF" />
            )}
            <Text className="text-xs sm:text-sm font-extrabold text-white">
              {exportingPoster
                ? "Preparing PNG..."
                : "Download High-Res 1080×1350 PNG"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
});
