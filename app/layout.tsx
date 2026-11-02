import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "MendIA | Naturaleza que conversa", description: "Feria de Ciencias 2026 — Escuela N.º 4-174 Joaquín Salvador Lavado" };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="es"><body>{children}</body></html>; }
