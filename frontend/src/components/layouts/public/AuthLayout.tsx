"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import Logo from "@/asset/svg/Logo";
import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/themeProvider";

export type AuthShowcasePreset =
  | "login"
  | "signup-student"
  | "signup-instructor"
  | "otp"
  | "reset-password";

interface ShowcaseSlide {
  key: AuthShowcasePreset;
  image: string;
  alt: string;
  pill: string;
  quote: string;
  author: string;
  role: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    key: "login",
    image: "/images/auth/login-returning-scholar.png",
    alt: "Returning Scholarly student studying in a quiet library with an origami AI companion",
    pill: "BETTERAUTH · HTTP-ONLY REDIS SESSIONS",
    quote:
      "“Scholarly cut our CS-401 grading cycle in half while giving every student a grounded Socratic tutor available at midnight before exams.”",
    author: "Dr. Samira Tasnim",
    role: "Senior Instructor, Systems Engineering · BRAC University",
  },
  {
    key: "signup-student",
    image: "/images/auth/signup-student-ai.png",
    alt: "Student taking notes beside a glowing AI origami assistant",
    pill: "AI-FIRST LEARNING · 28,400+ LEARNERS",
    quote:
      "“From my first OTP login to earning a verifiable TypeScript Systems certificate, Scholarly kept every milestone focused and distraction-free.”",
    author: "Nafis Rahman",
    role: "Junior Software Engineer, Dhaka · Verified ID #88412",
  },
  {
    key: "signup-instructor",
    image: "/images/auth/signup-instructor-ai.png",
    alt: "Instructor presenting with an AI rubric grading hologram",
    pill: "INSTRUCTOR STUDIO · AI RUBRIC GRADING",
    quote:
      "“Scholarly’s AI co-pilot drafts structured rubric feedback for 120 lab submissions in minutes, leaving me free to mentor students one-on-one.”",
    author: "Prof. Tariqul Islam",
    role: "Department Chair, Computer Science · NSU",
  },
  {
    key: "otp",
    image: "/images/auth/otp-verification-seal.png",
    alt: "Sealed leather envelope with glowing verification orbs and origami crest",
    pill: "ZERO-TRUST EMAIL VERIFICATION · 6-DIGIT OTP",
    quote:
      "“Institutional buyers ask about auth hardening on day one. BetterAuth, hashed OTPs, and Redis-backed role checks cleared our security review immediately.”",
    author: "Kamrul Hasan",
    role: "Director, Apex Tech Academy",
  },
  {
    key: "reset-password",
    image: "/images/auth/reset-password-panel.png",
    alt: "Scholarly notebook with a brass key, glowing cyan origami bird, and warm brass desk lamp",
    pill: "BETTERAUTH · 15-MINUTE SINGLE-USE TOKEN",
    quote:
      "“When a student forgets their password minutes before a quiz, single-use reset tokens and instant Redis session revocation keep accounts safe without slowing anyone down.”",
    author: "Rashedul Karim",
    role: "Lead Platform Engineer, Scholarly Security",
  },
];

function presetFromPathname(pathname: string): AuthShowcasePreset {
  if (pathname.startsWith("/register")) return "signup-student";
  if (pathname.startsWith("/account-verify")) return "otp";
  if (
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password")
  ) {
    return "reset-password";
  }
  return "login";
}

interface AuthShowcaseContextValue {
  preset: AuthShowcasePreset;
  setPreset: (preset: AuthShowcasePreset) => void;
}

const AuthShowcaseContext = createContext<AuthShowcaseContextValue>({
  preset: "login",
  setPreset: () => {},
});

export function useAuthShowcase() {
  return useContext(AuthShowcaseContext);
}

export function AuthModeToggle({ active }: { active: "login" | "register" }) {
  return (
    <div
      role="tablist"
      aria-label="Authentication mode"
      className="flex h-[42px] w-full gap-1 rounded-[10px] border border-border bg-muted p-1"
    >
      {active === "login" ? (
        <span
          role="tab"
          aria-selected="true"
          className="flex flex-1 items-center justify-center rounded-[7px] bg-card text-[13px] font-semibold text-foreground shadow-[0px_1px_3px_0px_rgba(0,0,0,0.08)]"
        >
          Log In
        </span>
      ) : (
        <Link
          role="tab"
          aria-selected="false"
          href="/login"
          className="flex flex-1 items-center justify-center rounded-[7px] text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Log In
        </Link>
      )}

      {active === "register" ? (
        <span
          role="tab"
          aria-selected="true"
          className="flex flex-1 items-center justify-center rounded-[7px] bg-card text-[13px] font-semibold text-foreground shadow-[0px_1px_3px_0px_rgba(0,0,0,0.08)]"
        >
          Sign Up
        </span>
      ) : (
        <Link
          role="tab"
          aria-selected="false"
          href="/register"
          className="flex flex-1 items-center justify-center rounded-[7px] text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Sign Up
        </Link>
      )}
    </div>
  );
}

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const routePreset = presetFromPathname(pathname);
  const [override, setOverride] = useState<{
    pathname: string;
    preset: AuthShowcasePreset;
  } | null>(null);
  const [slideOverride, setSlideOverride] = useState<{
    key: string;
    index: number;
  } | null>(null);

  const preset =
    override && override.pathname === pathname ? override.preset : routePreset;

  const setPreset = useCallback(
    (next: AuthShowcasePreset) => {
      setOverride((prev) =>
        prev && prev.pathname === pathname && prev.preset === next
          ? prev
          : { pathname, preset: next },
      );
    },
    [pathname],
  );

  const contextValue = useMemo(
    () => ({ preset, setPreset }),
    [preset, setPreset],
  );
  const activeSlide =
    SHOWCASE_SLIDES.find((s) => s.key === preset) ?? SHOWCASE_SLIDES[0];
  const slideKey = `${pathname}:${preset}`;
  const defaultSlideIndex = Math.max(
    0,
    SHOWCASE_SLIDES.findIndex((s) => s.key === preset),
  );
  const slideIndex =
    slideOverride && slideOverride.key === slideKey
      ? slideOverride.index
      : defaultSlideIndex;
  const testimonial = SHOWCASE_SLIDES[slideIndex] ?? activeSlide;

  const handleCycle = (delta: number) => {
    const nextIndex =
      (slideIndex + delta + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length;
    setSlideOverride({ key: slideKey, index: nextIndex });
  };

  return (
    <AuthShowcaseContext.Provider value={contextValue}>
      <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-2">
        <div className="flex min-h-screen flex-col justify-between bg-background">
          <header className="flex items-center justify-between px-6 pt-7 pb-3.5 sm:px-10">
            <Link href="/" className="flex items-center gap-2.5">
              <Logo size={28} />
              <span className="font-heading text-[18px] font-bold tracking-[-0.02em] text-foreground">
                Scholarly
              </span>
            </Link>

            <div className="flex items-center gap-3.5">
              <Link
                href="/"
                className="text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
              >
                ← Back to home
              </Link>
              <button
                type="button"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                aria-label="Toggle color theme"
                className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card transition-colors hover:bg-muted"
              >
                <Image
                  src="/images/landing/theme-moon.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="block size-4 dark:hidden"
                />
                <Image
                  src="/images/landing/theme-sun.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="hidden size-4 dark:block"
                />
              </button>
            </div>
          </header>

          <main className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
            <div className="w-full max-w-[400px]">{children}</div>
          </main>

          <footer className="flex items-center justify-between px-6 pt-2.5 pb-6 text-[12px] text-muted-foreground sm:px-10">
            <p>© 2026 Scholarly by Team_Derivatives</p>
            <div className="flex items-center gap-4">
              <Link
                href="/about-us"
                className="transition-colors hover:text-foreground"
              >
                Privacy
              </Link>
              <Link
                href="/about-us"
                className="transition-colors hover:text-foreground"
              >
                Terms
              </Link>
            </div>
          </footer>
        </div>

        <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:p-4">
          <div className="relative h-full w-full overflow-hidden rounded-[20px] bg-[#0c3331]">
            <Image
              key={activeSlide.image}
              src={activeSlide.image}
              alt={activeSlide.alt}
              fill
              priority
              quality={95}
              sizes="(min-width: 1280px) 50vw, 720px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, rgba(9, 9, 11, 0.42) 0%, rgba(9, 9, 11, 0) 22%, rgba(9, 9, 11, 0) 60%, rgba(9, 9, 11, 0.8) 100%)",
              }}
            />

            <div className="relative z-10 flex h-full flex-col justify-between p-8">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#99f6e4]/35 bg-[#09090b]/45 px-3.5 py-[7px] backdrop-blur-[7px]">
                <span className="size-[7px] rounded-full bg-[#2dd4bf]" />
                <span className="font-mono text-[11px] font-medium tracking-[0.05em] text-[#99f6e4]">
                  {activeSlide.pill}
                </span>
              </div>

              <div className="flex flex-col gap-[18px] rounded-[16px] border border-white/[0.18] bg-[#09090b]/[0.58] px-7 py-6 backdrop-blur-[10px]">
                <p className="text-[16px] leading-[25px] text-[#f4f4f5]">
                  {testimonial.quote}
                </p>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate font-heading text-[16px] font-semibold text-white">
                      {testimonial.author}
                    </p>
                    <p className="truncate text-[13px] text-[#cbd5e1]">
                      {testimonial.role}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCycle(-1)}
                      aria-label="Previous testimonial"
                      className={cn(
                        "flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-[15px] font-medium text-[#f4f4f5] transition-colors hover:bg-white/20",
                      )}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycle(1)}
                      aria-label="Next testimonial"
                      className={cn(
                        "flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-[15px] font-medium text-[#f4f4f5] transition-colors hover:bg-white/20",
                      )}
                    >
                      →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </AuthShowcaseContext.Provider>
  );
}
