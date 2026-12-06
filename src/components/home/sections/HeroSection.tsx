import React from "react";
import {
  Platform,
  Pressable,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, ListChecks, Medal, Sparkles } from "@/components/ui/Icons";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";

/**
 * Hero / Front section (Zone 1: Top Sky & Alif Dandelion Crown with live countdown and 2 CTAs).
 */
export const HeroSection = React.memo(function HeroSection() {
  const router = useRouter();
  const { targetStartIso } = useHomeData();

  return (
    <View
      nativeID="hero-section"
      className="bg-parallax-crown mx-auto items-center"
      style={
        Platform.OS === "web"
          ? ({
              width: "min(92%, 920px)",
              paddingTop: 28,
              paddingBottom: 24,
              textAlign: "center",
              position: "relative",
              zIndex: 10,
            } as unknown as ViewStyle)
          : {
              width: "92%",
              maxWidth: 920,
              paddingTop: 28,
              paddingBottom: 24,
              position: "relative",
              zIndex: 10,
            }
      }
    >
      {/* 1. Compact Edition Pill */}
      <View
        className="hero-enter hero-delay-1 flex-row items-center justify-center gap-1.5 shadow-sm"
        style={{
          height: 32,
          paddingHorizontal: 16,
          borderRadius: 999,
          backgroundColor: "#FFD100",
        }}
      >
        <Sparkles size={12} color="#0038FF" />
        <Text
          className="uppercase text-[#0038FF]"
          style={{
            fontSize: 11.5,
            fontWeight: "800",
            letterSpacing: 1.1,
          }}
        >
          ALIF ARTS &amp; LIT FEST &apos;26
        </Text>
      </View>

      {/* 2. Bold Main Display Title */}
      <View
        className="hero-enter hero-delay-2 items-center"
        style={{
          marginTop: 14,
          marginBottom: 10,
          maxWidth: 760,
          width: "100%",
        }}
      >
        <Text
          accessibilityRole="header"
          className="fest-hero-halo fest-hero-title text-center text-[#0038FF]"
          style={
            Platform.OS === "web"
              ? ({
                  fontSize: "clamp(2.8rem, 7vw, 5.2rem)",
                } as unknown as TextStyle)
              : {
                  fontSize: 44,
                  fontWeight: "900",
                  lineHeight: 48,
                  textAlign: "center",
                }
          }
        >
          ALIF{" "}
          <Text
            className="fest-hero-gradient-text"
            style={Platform.OS === "web" ? undefined : { color: "#E6007E" }}
          >
            2K26
          </Text>
        </Text>
      </View>

      {/* 3. Short 3-5 Word Tagline Pill */}
      <View
        className="hero-enter hero-delay-3 items-center justify-center"
        style={
          Platform.OS === "web"
            ? ({
                marginBottom: 22,
                paddingVertical: 8,
                paddingHorizontal: 20,
                borderRadius: 999,
                backgroundColor: "rgba(255, 255, 255, 0.82)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.78)",
                boxShadow: "0 8px 22px rgba(0, 56, 255, 0.08)",
              } as unknown as ViewStyle)
            : {
                marginBottom: 20,
                paddingVertical: 8,
                paddingHorizontal: 20,
                borderRadius: 999,
                backgroundColor: "rgba(255, 255, 255, 0.88)",
              }
        }
      >
        <Text
          className="text-center font-extrabold tracking-tight text-[#E6007E]"
          style={
            Platform.OS === "web"
              ? ({
                  fontSize: "clamp(0.95rem, 1.8vw, 1.15rem)",
                } as unknown as TextStyle)
              : { fontSize: 15, fontWeight: "800", textAlign: "center" }
          }
        >
          Manhaj Art &amp; Literature
        </Text>
      </View>

      {/* 4. 4 Compact Squircle Countdown Boxes */}
      <View className="hero-enter hero-delay-4 w-full items-center">
        <CountdownTimer targetIso={targetStartIso} variant="squircle" />
      </View>

      {/* 5. 2 Sleek Squircle CTA Buttons */}
      <View
        className="hero-enter hero-delay-5 flex-row flex-wrap items-center justify-center"
        style={{ gap: 12 }}
      >
        <Pressable
          onPress={() => navigateWithCurtain(router, "/results", "Results")}
          className="flex-row items-center justify-center gap-2 active:scale-[0.98]"
          style={
            Platform.OS === "web"
              ? ({
                  height: 48,
                  paddingHorizontal: 26,
                  borderRadius: 20,
                  backgroundImage:
                    "linear-gradient(135deg, #0038FF 0%, #0055FF 100%)",
                  boxShadow: "0 10px 24px rgba(0, 56, 255, 0.28)",
                } as unknown as ViewStyle)
              : {
                  height: 48,
                  paddingHorizontal: 24,
                  borderRadius: 20,
                  backgroundColor: "#0038FF",
                }
          }
        >
          <Medal size={16} color="#FFFFFF" />
          <Text className="text-sm font-extrabold text-white">
            Live Results
          </Text>
          <ArrowRight size={16} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() => navigateWithCurtain(router, "/programs", "Programs")}
          className="flex-row items-center justify-center gap-2 active:scale-[0.98]"
          style={
            Platform.OS === "web"
              ? ({
                  height: 48,
                  paddingHorizontal: 26,
                  borderRadius: 20,
                  backgroundColor: "rgba(255, 255, 255, 0.90)",
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  border: "2px solid #E6007E",
                  boxShadow: "0 8px 20px rgba(230, 0, 126, 0.14)",
                } as unknown as ViewStyle)
              : {
                  height: 48,
                  paddingHorizontal: 24,
                  borderRadius: 20,
                  backgroundColor: "rgba(255, 255, 255, 0.92)",
                  borderWidth: 2,
                  borderColor: "#E6007E",
                }
          }
        >
          <ListChecks size={15} color="#E6007E" />
          <Text className="text-sm font-extrabold text-[#E6007E]">
            Programs
          </Text>
          <ArrowRight size={15} color="#E6007E" />
        </Pressable>
      </View>
    </View>
  );
});
