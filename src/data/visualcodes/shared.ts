export interface FaqItem {
  question: string;
  answer: string;
  androidAnswer?: string;
}

export const SHARED_BRAND = {
  webName: "QR Code",
  webStudioName: "QR Studio",
  appName: "Qr",
  studioDefaultUrl: "https://example.com",
} as const;

export const SHARED_LIGHT_TOKENS = {
  canvasBase: "#F8F8FA",
  canvasFog: "#F4F4F8",
  inkPrimary: "#111216",
  inkHover: "#1E2028",
  inkSecondary: "#525866",
  inkMuted: "#6E7485",
  ctaDark: "#14151A",
  ctaText: "#FFFFFF",
  accentCobalt: "#3B5BFF",
  surfaceGlass: "#FFFFFF",
  surfacePanel: "#F4F4F8",
  surfaceControl: "#ECEEF3",
  surfaceSliderFill: "#D8E0FF",
  hairline: "#E5E7EF",
  semanticSuccess: "#059669",
  semanticSuccessBg: "#E7F7F0",
  semanticWarn: "#B45309",
  semanticWarnBg: "#FEF3C7",
  semanticDanger: "#E11D48",
  semanticDangerBg: "#FFE4E6",
} as const;

export const SHARED_FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is it really free?",
    answer:
      "Yes. No account, no watermark, no subscription and no trial limit. Create as many QR codes as you like in Studio and download clean high-resolution PNG files.",
    androidAnswer:
      "Yes. No account, no watermark, no subscription and no trial limit. Create as many QR codes as you like in Studio and save clean high-resolution PNG files.",
  },
  {
    question: "Does the QR code expire?",
    answer:
      "No. Your link or text is encoded directly into the QR code without passing through any server or redirect, so it keeps working permanently and never tracks scans.",
  },
  {
    question: "Can I use my own image or edit an existing design?",
    answer:
      "Both. Drag and drop any image into Studio, or open any QR code from the gallery and click Edit this to load and customize its artwork directly with your own link, framing, and filters.",
    androidAnswer:
      "Both. Pick any image from your phone into Studio, or open any QR code from the gallery and tap Edit this to load and customize its artwork directly with your own link, framing, and filters.",
  },
  {
    question: "Can I change the link after printing?",
    answer:
      "No—because there is no middleman server, the destination is baked straight into the QR code pattern. Double-check your link and test scanning before printing.",
  },
  {
    question: "Will my QR code actually scan?",
    answer:
      "Studio runs a live readability check after every adjustment and warns you if dots become hard to decode. Still, always test the exported PNG on two different phone cameras before printing.",
  },
  {
    question: "Which images work best?",
    answer:
      "Images with a clear central subject, balanced contrast, and clean edges work best. Use the Subject area controls to keep key details light while raising Scan protection on the background.",
  },
  {
    question: "Are my images uploaded anywhere?",
    answer:
      "No. Every QR code is generated and rendered 100% client-side inside your browser. Your images and links never leave your device.",
    androidAnswer:
      "No. Every QR code is generated and rendered 100% locally on your device using native code. Your images and links never leave your phone.",
  },
  {
    question: "Can I use exported QR codes commercially?",
    answer:
      "Yes. Any QR code you export from Studio is yours to use for personal or commercial projects—just make sure you have the rights to any custom image you supply.",
  },
];
