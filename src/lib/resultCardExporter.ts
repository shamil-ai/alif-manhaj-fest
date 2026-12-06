import { PublicResultRow } from "@/types/database";

export const POSTER_OUTPUT_WIDTH = 1080;
export const POSTER_OUTPUT_HEIGHT = 1350;

export type PosterTemplateId =
  | "template-1"
  | "template-2"
  | "template-3"
  | "template-4"
  | "template-5"
  | "template-6";

export type PosterFontFamily = "PosterItemFont" | "PosterWinnerFont";
export type PosterFontWeight = "300" | "400" | "500" | "600" | "700";

export interface TextSlotSpec {
  x: number;
  y: number;
  maxWidth: number;
  fontSize: number;
  fontFamily: PosterFontFamily;
  fontWeight: PosterFontWeight;
  color: string;
  align: CanvasTextAlign;
  rotationDeg: number;
  uppercase: boolean;
  maxLines?: number;
  lineHeight?: number;
}

export interface WinnerSlotSpec {
  rank?: TextSlotSpec & { prefix?: string };
  name: TextSlotSpec;
  team: TextSlotSpec;
}

export interface PosterTemplateSpec {
  id: PosterTemplateId;
  label: string;
  subtitle: string;
  imagePath: string;
  thumbPath: string;
  width: number;
  height: number;
  category: TextSlotSpec;
  itemName: TextSlotSpec;
  itemCode?: TextSlotSpec;
  winners: [WinnerSlotSpec, WinnerSlotSpec, WinnerSlotSpec];
}

export const POSTER_TEMPLATES: PosterTemplateSpec[] = [
  {
    id: "template-1",
    label: "Style 1",
    subtitle: "Cracked Stone",
    imagePath: "/poster-templates/template-1.webp",
    thumbPath: "/poster-templates/thumb-1.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 976,
      y: 1114,
      maxWidth: 195,
      fontSize: 144,
      fontFamily: "PosterItemFont",
      fontWeight: "300",
      color: "#D29954",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    category: {
      x: 916,
      y: 924,
      maxWidth: 240,
      fontSize: 31,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#FFFFFF",
      align: "left",
      rotationDeg: -90,
      uppercase: false,
    },
    itemName: {
      x: 944,
      y: 924,
      maxWidth: 420,
      maxLines: 2,
      lineHeight: 34,
      fontSize: 31,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#D09956",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    winners: [
      {
        rank: {
          prefix: "01",
          x: 536,
          y: 555,
          maxWidth: 120,
          fontSize: 30,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 536,
          y: 591,
          maxWidth: 385,
          fontSize: 35,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 536,
          y: 621,
          maxWidth: 365,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "02",
          x: 536,
          y: 680,
          maxWidth: 120,
          fontSize: 30,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 536,
          y: 716,
          maxWidth: 385,
          fontSize: 35,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 536,
          y: 746,
          maxWidth: 365,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "03",
          x: 536,
          y: 805,
          maxWidth: 120,
          fontSize: 30,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 536,
          y: 841,
          maxWidth: 385,
          fontSize: 35,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 536,
          y: 871,
          maxWidth: 365,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "center",
          rotationDeg: 0,
          uppercase: true,
        },
      },
    ],
  },

  {
    id: "template-2",
    label: "Style 2",
    subtitle: "Crimson Clock",
    imagePath: "/poster-templates/template-2.webp",
    thumbPath: "/poster-templates/thumb-2.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 210,
      y: 1300,
      maxWidth: 220,
      fontSize: 170,
      fontFamily: "PosterItemFont",
      fontWeight: "300",
      color: "rgba(105, 10, 8, 0.72)",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    category: {
      x: 136,
      y: 1068,
      maxWidth: 325,
      fontSize: 31,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#140606",
      align: "left",
      rotationDeg: -90,
      uppercase: false,
    },
    itemName: {
      x: 172,
      y: 1068,
      maxWidth: 540,
      maxLines: 2,
      lineHeight: 35,
      fontSize: 30,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#D29954",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    winners: [
      {
        name: {
          x: 432,
          y: 755,
          maxWidth: 420,
          fontSize: 38,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 432,
          y: 787,
          maxWidth: 400,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "500",
          color: "#140606",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        name: {
          x: 432,
          y: 865,
          maxWidth: 420,
          fontSize: 38,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 432,
          y: 897,
          maxWidth: 400,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "500",
          color: "#140606",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        name: {
          x: 432,
          y: 975,
          maxWidth: 420,
          fontSize: 38,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 432,
          y: 1007,
          maxWidth: 400,
          fontSize: 24,
          fontFamily: "PosterWinnerFont",
          fontWeight: "500",
          color: "#140606",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
    ],
  },

  {
    id: "template-3",
    label: "Style 3",
    subtitle: "Gold Chain",
    imagePath: "/poster-templates/template-3.webp",
    thumbPath: "/poster-templates/thumb-3.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 245,
      y: 765,
      maxWidth: 235,
      fontSize: 175,
      fontFamily: "PosterItemFont",
      fontWeight: "300",
      color: "#DA935A",
      align: "left",
      rotationDeg: 0,
      uppercase: true,
    },
    category: {
      x: 718,
      y: 662,
      maxWidth: 290,
      fontSize: 30,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#120606",
      align: "left",
      rotationDeg: 0,
      uppercase: false,
    },
    itemName: {
      x: 718,
      y: 702,
      maxWidth: 290,
      maxLines: 3,
      lineHeight: 34,
      fontSize: 27,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#E5B887",
      align: "left",
      rotationDeg: 0,
      uppercase: true,
    },
    winners: [
      {
        rank: {
          prefix: "01",
          x: 528,
          y: 518,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        name: {
          x: 566,
          y: 518,
          maxWidth: 230,
          fontSize: 33,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        team: {
          x: 600,
          y: 518,
          maxWidth: 230,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#E2A068",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "02",
          x: 528,
          y: 795,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        name: {
          x: 566,
          y: 795,
          maxWidth: 230,
          fontSize: 33,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        team: {
          x: 600,
          y: 795,
          maxWidth: 230,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#E2A068",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "03",
          x: 528,
          y: 1072,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        name: {
          x: 566,
          y: 1072,
          maxWidth: 230,
          fontSize: 33,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
        team: {
          x: 600,
          y: 1072,
          maxWidth: 230,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#E2A068",
          align: "left",
          rotationDeg: -90,
          uppercase: true,
        },
      },
    ],
  },

  {
    id: "template-4",
    label: "Style 4",
    subtitle: "Red Window",
    imagePath: "/poster-templates/template-4.webp",
    thumbPath: "/poster-templates/thumb-4.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 734,
      y: 1066,
      maxWidth: 215,
      fontSize: 165,
      fontFamily: "PosterItemFont",
      fontWeight: "300",
      color: "#D29954",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    category: {
      x: 695,
      y: 597,
      maxWidth: 145,
      fontSize: 31,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#FFFFFF",
      align: "left",
      rotationDeg: -90,
      uppercase: false,
    },
    itemName: {
      x: 656,
      y: 842,
      maxWidth: 235,
      maxLines: 3,
      lineHeight: 34,
      fontSize: 28,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#D09956",
      align: "left",
      rotationDeg: -90,
      uppercase: true,
    },
    winners: [
      {
        rank: {
          prefix: "01",
          x: 332,
          y: 515,
          maxWidth: 90,
          fontSize: 29,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 332,
          y: 549,
          maxWidth: 278,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 332,
          y: 578,
          maxWidth: 270,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CC9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "02",
          x: 332,
          y: 665,
          maxWidth: 90,
          fontSize: 29,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 332,
          y: 699,
          maxWidth: 278,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 332,
          y: 728,
          maxWidth: 270,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CC9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "03",
          x: 332,
          y: 815,
          maxWidth: 90,
          fontSize: 29,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 332,
          y: 849,
          maxWidth: 278,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 332,
          y: 878,
          maxWidth: 270,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CC9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
    ],
  },

  {
    id: "template-5",
    label: "Style 5",
    subtitle: "Torn Paper",
    imagePath: "/poster-templates/template-5.webp",
    thumbPath: "/poster-templates/thumb-5.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 196,
      y: 554,
      maxWidth: 165,
      fontSize: 94,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "rgba(255, 255, 255, 0.14)",
      align: "left",
      rotationDeg: -68,
      uppercase: true,
    },
    category: {
      x: 308,
      y: 462,
      maxWidth: 320,
      fontSize: 36,
      fontFamily: "PosterWinnerFont",
      fontWeight: "300",
      color: "#1F2937",
      align: "left",
      rotationDeg: 0,
      uppercase: false,
    },
    itemName: {
      x: 308,
      y: 512,
      maxWidth: 640,
      maxLines: 1,
      fontSize: 38,
      fontFamily: "PosterWinnerFont",
      fontWeight: "600",
      color: "#991B1B",
      align: "left",
      rotationDeg: 0,
      uppercase: false,
    },
    winners: [
      {
        name: {
          x: 341,
          y: 590,
          maxWidth: 215,
          maxLines: 2,
          lineHeight: 33,
          fontSize: 27,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#111827",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
        team: {
          x: 341,
          y: 655,
          maxWidth: 215,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#374151",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
      },
      {
        name: {
          x: 576,
          y: 590,
          maxWidth: 215,
          maxLines: 2,
          lineHeight: 33,
          fontSize: 27,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#111827",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
        team: {
          x: 576,
          y: 655,
          maxWidth: 215,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#374151",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
      },
      {
        name: {
          x: 822,
          y: 590,
          maxWidth: 215,
          maxLines: 2,
          lineHeight: 33,
          fontSize: 27,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#111827",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
        team: {
          x: 822,
          y: 655,
          maxWidth: 215,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#374151",
          align: "center",
          rotationDeg: 0,
          uppercase: false,
        },
      },
    ],
  },

  {
    id: "template-6",
    label: "Style 6",
    subtitle: "Book Ribbon",
    imagePath: "/poster-templates/template-6.webp",
    thumbPath: "/poster-templates/thumb-6.webp",
    width: 1080,
    height: 1350,
    itemCode: {
      x: 95,
      y: 1052,
      maxWidth: 175,
      fontSize: 134,
      fontFamily: "PosterItemFont",
      fontWeight: "300",
      color: "#D29954",
      align: "left",
      rotationDeg: 0,
      uppercase: true,
    },
    category: {
      x: 269,
      y: 879,
      maxWidth: 280,
      fontSize: 31,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#FFFFFF",
      align: "left",
      rotationDeg: 0,
      uppercase: false,
    },
    itemName: {
      x: 269,
      y: 979,
      maxWidth: 325,
      maxLines: 3,
      lineHeight: 36,
      fontSize: 27,
      fontFamily: "PosterItemFont",
      fontWeight: "500",
      color: "#D29954",
      align: "left",
      rotationDeg: 0,
      uppercase: true,
    },
    winners: [
      {
        rank: {
          prefix: "01",
          x: 668,
          y: 580,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 668,
          y: 615,
          maxWidth: 360,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 668,
          y: 645,
          maxWidth: 350,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "02",
          x: 668,
          y: 745,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 668,
          y: 780,
          maxWidth: 360,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 668,
          y: 810,
          maxWidth: 350,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
      {
        rank: {
          prefix: "03",
          x: 668,
          y: 910,
          maxWidth: 90,
          fontSize: 28,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        name: {
          x: 668,
          y: 945,
          maxWidth: 360,
          fontSize: 34,
          fontFamily: "PosterWinnerFont",
          fontWeight: "700",
          color: "#FFFFFF",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
        team: {
          x: 668,
          y: 975,
          maxWidth: 350,
          fontSize: 23,
          fontFamily: "PosterWinnerFont",
          fontWeight: "400",
          color: "#CD9959",
          align: "left",
          rotationDeg: 0,
          uppercase: true,
        },
      },
    ],
  },
];

const POSTER_FONT_SPECS: Array<{
  family: PosterFontFamily;
  weight: PosterFontWeight;
  url: string;
}> = [
  {
    family: "PosterItemFont",
    weight: "300",
    url: "/fonts/poster/orbitron-light.ttf",
  },
  {
    family: "PosterItemFont",
    weight: "500",
    url: "/fonts/poster/orbitron-medium.ttf",
  },
  {
    family: "PosterItemFont",
    weight: "700",
    url: "/fonts/poster/orbitron-bold.ttf",
  },
  {
    family: "PosterWinnerFont",
    weight: "300",
    url: "/fonts/poster/poppins-light.ttf",
  },
  {
    family: "PosterWinnerFont",
    weight: "400",
    url: "/fonts/poster/poppins-regular.ttf",
  },
  {
    family: "PosterWinnerFont",
    weight: "500",
    url: "/fonts/poster/poppins-medium.ttf",
  },
  {
    family: "PosterWinnerFont",
    weight: "600",
    url: "/fonts/poster/poppins-semibold.ttf",
  },
  {
    family: "PosterWinnerFont",
    weight: "700",
    url: "/fonts/poster/poppins-bold.ttf",
  },
];

let fontsLoadedPromise: Promise<void> | null = null;
const imageCache = new Map<string, HTMLImageElement>();

export async function ensurePosterFontsLoaded(): Promise<void> {
  if (typeof document === "undefined") return;
  if (!fontsLoadedPromise) {
    fontsLoadedPromise = (async () => {
      if (typeof FontFace !== "undefined" && document.fonts) {
        const fontSet = document.fonts as FontFaceSet & {
          add?: (face: FontFace) => void;
        };
        const loaders = POSTER_FONT_SPECS.map(async (spec) => {
          const face = new FontFace(spec.family, `url(${spec.url})`, {
            weight: spec.weight,
            style: "normal",
          });
          const loaded = await face.load();
          fontSet.add?.(loaded);
        });
        await Promise.all(loaders);
      }
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    })();
  }
  return fontsLoadedPromise;
}

function loadTemplateImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function formatCodeDigits(itemCode?: string): string {
  const digits = (itemCode ?? "").match(/\d+/)?.[0];
  if (!digits) return "01";
  return digits.padStart(2, "0");
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  if (maxLines <= 1) return [text];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [text];

  const lines: string[] = [];
  let current = "";
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(" ");
        break;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawSlotText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  slot: TextSlotSpec
): void {
  const text = (slot.uppercase ? rawText.toUpperCase() : rawText).trim();
  if (!text) return;

  ctx.save();
  ctx.translate(slot.x, slot.y);
  if (slot.rotationDeg !== 0) {
    ctx.rotate((slot.rotationDeg * Math.PI) / 180);
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = slot.align;
  ctx.fillStyle = slot.color;

  const maxLines = slot.maxLines ?? 1;
  ctx.font = `${slot.fontWeight} ${slot.fontSize}px "${slot.fontFamily}", sans-serif`;
  const lines = wrapTextLines(ctx, text, slot.maxWidth, maxLines);

  const lineGap = slot.lineHeight ?? Math.round(slot.fontSize * 1.18);
  lines.forEach((line, lineIdx) => {
    let fontSize = slot.fontSize;
    ctx.font = `${slot.fontWeight} ${fontSize}px "${slot.fontFamily}", sans-serif`;
    const measured = ctx.measureText(line).width;
    if (measured > slot.maxWidth && measured > 0) {
      fontSize = Math.max(10, Math.floor(slot.fontSize * (slot.maxWidth / measured)));
      ctx.font = `${slot.fontWeight} ${fontSize}px "${slot.fontFamily}", sans-serif`;
    }
    ctx.fillText(line, 0, lineIdx * lineGap);
  });

  ctx.restore();
}

export interface ExportResultPosterParams {
  templateId?: PosterTemplateId;
  itemName: string;
  itemCode?: string;
  categoryName: string;
  winners: PublicResultRow[];
  scale?: number;
}

export async function renderResultPosterDataUrl(
  params: ExportResultPosterParams
): Promise<string | null> {
  if (typeof document === "undefined") return null;

  const tpl =
    POSTER_TEMPLATES.find((t) => t.id === params.templateId) ??
    POSTER_TEMPLATES[0];

  await ensurePosterFontsLoaded();
  const bgImage = await loadTemplateImage(tpl.imagePath);

  const scale = params.scale ?? 1;
  const outWidth = POSTER_OUTPUT_WIDTH;
  const outHeight = POSTER_OUTPUT_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(outWidth * scale);
  canvas.height = Math.round(outHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.save();
  if (scale !== 1) {
    ctx.scale(scale, scale);
  }

  ctx.drawImage(bgImage, 0, 0, outWidth, outHeight);

  if (tpl.itemCode) {
    drawSlotText(ctx, formatCodeDigits(params.itemCode), tpl.itemCode);
  }

  drawSlotText(ctx, params.categoryName, tpl.category);
  drawSlotText(ctx, params.itemName, tpl.itemName);

  const sorted = [...params.winners]
    .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
    .slice(0, 3);

  tpl.winners.forEach((slot, idx) => {
    const row = sorted[idx];
    if (!row) return;
    if (slot.rank) {
      const rankNum = row.position ?? idx + 1;
      const prefix = String(rankNum).padStart(2, "0");
      drawSlotText(ctx, prefix, slot.rank);
    }
    drawSlotText(ctx, row.candidate_name, slot.name);
    drawSlotText(ctx, row.team_name, slot.team);
  });

  ctx.restore();
  return canvas.toDataURL("image/png");
}

export async function downloadResultCardAsPng(
  params: ExportResultPosterParams
): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const dataUrl = await renderResultPosterDataUrl({ ...params, scale: 1 });
  if (!dataUrl) return false;

  const link = document.createElement("a");
  const safeName = params.itemName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const tplSlug = params.templateId ?? "template-1";
  link.download = `${safeName}-${tplSlug}-result.png`;
  link.href = dataUrl;
  link.click();
  return true;
}
