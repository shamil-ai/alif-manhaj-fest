import React from "react";
import { Platform, Text, TextStyle, View, ViewStyle } from "react-native";

/**
 * Zone 4 River Valley: SIBĀQ-inspired minimal centered poetic theme block.
 * Single focused 47-word editorial statement floating gently over the tranquil river zone.
 */
export const ThemeSection = React.memo(function ThemeSection() {
  return (
    <View
      nativeID="theme-section"
      className="reveal-on-scroll mx-auto items-center"
      style={
        Platform.OS === "web"
          ? ({
              width: "min(88%, 680px)",
              marginTop: 18,
              marginBottom: 16,
              zIndex: 10,
            } as unknown as ViewStyle)
          : {
              width: "88%",
              maxWidth: 680,
              marginTop: 16,
              marginBottom: 16,
              zIndex: 10,
            }
      }
    >
      <View
        className="w-full items-center text-center"
        style={
          Platform.OS === "web"
            ? ({
                borderRadius: 28,
                paddingVertical: 26,
                paddingHorizontal: 28,
                backgroundColor: "rgba(255, 255, 255, 0.82)",
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                border: "1px solid rgba(255, 255, 255, 0.78)",
                boxShadow: "0 12px 32px rgba(0, 56, 255, 0.08)",
              } as unknown as ViewStyle)
            : {
                borderRadius: 28,
                paddingVertical: 24,
                paddingHorizontal: 22,
                backgroundColor: "rgba(255, 255, 255, 0.88)",
              }
        }
      >
        <View className="mb-2 rounded-full bg-[#E6007E]/10 px-3.5 py-1">
          <Text className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E6007E]">
            ALIF 2K26 THEME
          </Text>
        </View>

        <Text
          className="text-center font-black tracking-tight text-[#0038FF]"
          style={
            Platform.OS === "web"
              ? ({
                  fontSize: "clamp(1.4rem, 3vw, 1.95rem)",
                } as unknown as TextStyle)
              : { fontSize: 23, fontWeight: "900", textAlign: "center" }
          }
        >
          Rooted in Expression
        </Text>

        <Text
          className="mt-2.5 text-center text-[#1E293B]"
          style={
            Platform.OS === "web"
              ? ({
                  maxWidth: 560,
                  fontSize: "clamp(0.94rem, 1.5vw, 1.04rem)",
                  lineHeight: "1.7em",
                  fontWeight: "500",
                } as unknown as TextStyle)
              : {
                  maxWidth: 560,
                  fontSize: 15,
                  lineHeight: 24,
                  fontWeight: "500",
                  textAlign: "center",
                }
          }
        >
          Rising like an evergreen stem from shared heritage, Alif 2K26 celebrates
          voices of rhyme, calligraphy, debate, and melody. Across three sunlit
          days along Manhaj&apos;s campus stream, young creators gather as bridges of
          thought, turning tradition into living art, courage into craft, and every
          stage into shared wonder.
        </Text>
      </View>
    </View>
  );
});
