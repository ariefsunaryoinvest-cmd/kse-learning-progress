import Image from "next/image";
import { cn } from "@/lib/cn";

// Logo resmi KSE, tidak diubah: rasio asli, tanpa pemotongan, PNG transparan.
// `unoptimized` agar file disajikan apa adanya (tanpa kompresi ulang).
export function Logo({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/assets/logo-kse.png"
      alt="Logo Bimbel KSE — Karunia Smart Education"
      width={size}
      height={size}
      unoptimized
      priority
      className={cn("h-auto object-contain", className)}
      style={{ width: size, height: "auto" }}
    />
  );
}
