"use client";
import dynamic from "next/dynamic";
const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false });
export default function HeroArt({ className = "" }: { className?: string }) {
  return <div className={`poster relative overflow-hidden ${className}`}><HeroCanvas /></div>;
}
