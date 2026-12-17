import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 28, className }: LogoProps) {
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <Image
        src="/images/landing/scholarly-crest-light.svg"
        alt="Scholarly"
        width={size}
        height={size}
        className="block size-full object-contain dark:hidden"
        priority
      />
      <Image
        src="/images/landing/scholarly-crest-dark.svg"
        alt="Scholarly"
        width={size}
        height={size}
        className="hidden size-full object-contain dark:block"
        priority
      />
    </span>
  );
}
