import { Fraunces, Inter } from "next/font/google";

/** App-Schrift: alles in der Oberfläche. */
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

/** Marken-Schrift: nur Wortmarke, App-Icon, Pitch. */
export const fraunces = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fraunces", display: "swap" });

export const fontVariables = `${inter.variable} ${fraunces.variable}`;
