"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/providers/themeProvider";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  const handleToggle = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={handleToggle}
      aria-label="Toggle color theme"
      className="size-8 rounded-[4px] hover:bg-muted"
    >
      <Image
        src="/images/landing/theme-moon.svg"
        alt=""
        width={18}
        height={18}
        className="block size-[18px] dark:hidden"
      />
      <Image
        src="/images/landing/theme-sun.svg"
        alt=""
        width={18}
        height={18}
        className="hidden size-[18px] dark:block"
      />
    </Button>
  );
}
