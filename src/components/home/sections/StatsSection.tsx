import React from "react";
import { Platform, useWindowDimensions, View, ViewStyle } from "react-native";
import { BotanicalLeafStatCard } from "@/components/ui/BotanicalLeaves";
import { useHomeData } from "@/components/home/HomeDataContext";

/**
 * 4 Custom Illustrated Leaf Stat Containers (Zone 2 flanking the bridge & stream).
 */
export const StatsSection = React.memo(function StatsSection() {
  const { width } = useWindowDimensions();
  const isDesktopLeaves = width >= 768;
  const { liveCounts, scrollToSection } = useHomeData();

  if (isDesktopLeaves) {
    return (
      <View
        className="mx-auto relative"
        style={
          Platform.OS === "web"
            ? ({
                width: "min(94%, 1120px)",
                marginTop: 8,
                marginBottom: 28,
                height: 420,
                zIndex: 10,
              } as unknown as ViewStyle)
            : {
                width: "94%",
                maxWidth: 1120,
                marginTop: 8,
                marginBottom: 28,
                height: 420,
                zIndex: 10,
              }
        }
      >
        {/* Leaf Card 1: Upper-Left Margin */}
        <View
          className="bg-parallax-leaf-slow"
          style={
            Platform.OS === "web"
              ? ({
                  position: "absolute",
                  top: 0,
                  left: "4%",
                  width: "clamp(155px, 21vw, 220px)",
                  height: "clamp(170px, 23vw, 238px)",
                } as unknown as ViewStyle)
              : {
                  position: "absolute",
                  top: 0,
                  left: 24,
                  width: 190,
                  height: 210,
                }
          }
        >
          <View
            style={{
              width: "100%",
              height: "100%",
              transform: [{ rotate: "-8deg" }],
            }}
          >
            <BotanicalLeafStatCard
              variant={0}
              target={liveCounts.programs}
              suffix="+"
              label="Events"
              tiltDeg={-8}
              delayIndex={1}
              onPress={() =>
                scrollToSection("programs-section", "/programs", "Programs")
              }
            />
          </View>
        </View>

        {/* Leaf Card 2: Upper-Right Margin */}
        <View
          className="bg-parallax-leaf-fast"
          style={
            Platform.OS === "web"
              ? ({
                  position: "absolute",
                  top: 30,
                  right: "4%",
                  width: "clamp(155px, 21vw, 220px)",
                  height: "clamp(170px, 23vw, 238px)",
                } as unknown as ViewStyle)
              : {
                  position: "absolute",
                  top: 30,
                  right: 24,
                  width: 190,
                  height: 210,
                }
          }
        >
          <View
            style={{
              width: "100%",
              height: "100%",
              transform: [{ rotate: "8deg" }],
            }}
          >
            <BotanicalLeafStatCard
              variant={1}
              target={liveCounts.teams}
              suffix="+"
              label="Teams"
              tiltDeg={8}
              delayIndex={2}
              onPress={() =>
                scrollToSection(
                  "scoreboard-section",
                  "/leaderboard",
                  "Scoreboard"
                )
              }
            />
          </View>
        </View>

        {/* Leaf Card 3: Lower-Left Margin beside Bridge */}
        <View
          className="bg-parallax-leaf-fast"
          style={
            Platform.OS === "web"
              ? ({
                  position: "absolute",
                  top: 195,
                  left: "8%",
                  width: "clamp(158px, 21vw, 225px)",
                  height: "clamp(172px, 23vw, 242px)",
                } as unknown as ViewStyle)
              : {
                  position: "absolute",
                  top: 195,
                  left: 44,
                  width: 195,
                  height: 215,
                }
          }
        >
          <View
            style={{
              width: "100%",
              height: "100%",
              transform: [{ rotate: "-5deg" }],
            }}
          >
            <BotanicalLeafStatCard
              variant={2}
              target={liveCounts.candidates}
              suffix="+"
              label="Artists"
              tiltDeg={-5}
              delayIndex={3}
              onPress={() =>
                scrollToSection(
                  "find-me-section",
                  "/candidate-search",
                  "Find Me"
                )
              }
            />
          </View>
        </View>

        {/* Leaf Card 4: Lower-Right Margin beside River */}
        <View
          className="bg-parallax-leaf-slow"
          style={
            Platform.OS === "web"
              ? ({
                  position: "absolute",
                  top: 230,
                  right: "8%",
                  width: "clamp(158px, 21vw, 225px)",
                  height: "clamp(172px, 23vw, 242px)",
                } as unknown as ViewStyle)
              : {
                  position: "absolute",
                  top: 230,
                  right: 44,
                  width: 195,
                  height: 215,
                }
          }
        >
          <View
            style={{
              width: "100%",
              height: "100%",
              transform: [{ rotate: "6deg" }],
            }}
          >
            <BotanicalLeafStatCard
              variant={3}
              target={liveCounts.days}
              label="Days"
              tiltDeg={6}
              delayIndex={4}
              onPress={() =>
                scrollToSection("programs-section", "/schedule", "Schedule")
              }
            />
          </View>
        </View>
      </View>
    );
  }

  /* Mobile (< 768px): Staggered 2-Column Botanical Leaf Grid */
  return (
    <View
      className="mx-auto w-full flex-row items-start"
      style={{
        paddingHorizontal: 12,
        gap: 12,
        marginTop: 4,
        marginBottom: 24,
        zIndex: 10,
      }}
    >
      {/* Left Column: Leaf 1 & Leaf 3 */}
      <View className="flex-1" style={{ gap: 12 }}>
        <View style={{ width: "100%", height: 168 }}>
          <BotanicalLeafStatCard
            variant={0}
            target={liveCounts.programs}
            suffix="+"
            label="Events"
            tiltDeg={-4}
            delayIndex={1}
            onPress={() =>
              scrollToSection("programs-section", "/programs", "Programs")
            }
          />
        </View>
        <View style={{ width: "100%", height: 168 }}>
          <BotanicalLeafStatCard
            variant={2}
            target={liveCounts.candidates}
            suffix="+"
            label="Artists"
            tiltDeg={-3}
            delayIndex={3}
            onPress={() =>
              scrollToSection("find-me-section", "/candidate-search", "Find Me")
            }
          />
        </View>
      </View>

      {/* Right Column: Leaf 2 & Leaf 4 offset downward (marginTop: 26) */}
      <View className="flex-1" style={{ gap: 12, marginTop: 26 }}>
        <View style={{ width: "100%", height: 168 }}>
          <BotanicalLeafStatCard
            variant={1}
            target={liveCounts.teams}
            suffix="+"
            label="Teams"
            tiltDeg={4}
            delayIndex={2}
            onPress={() =>
              scrollToSection("scoreboard-section", "/leaderboard", "Scoreboard")
            }
          />
        </View>
        <View style={{ width: "100%", height: 168 }}>
          <BotanicalLeafStatCard
            variant={3}
            target={liveCounts.days}
            label="Days"
            tiltDeg={3}
            delayIndex={4}
            onPress={() =>
              scrollToSection("programs-section", "/schedule", "Schedule")
            }
          />
        </View>
      </View>
    </View>
  );
});
