import { Bricolage_Grotesque, DM_Sans } from "next/font/google";

export const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "800"],
  display: "swap",
  preload: false,
  variable: "--font-bricolage",
});

export const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

export const fontVariables = `${bricolage.variable} ${dmSans.variable}`;
