import Link from "next/link";

const SOCIAL_LINKS = [
  { label: "GitHub", href: "https://github.com" },
  { label: "LinkedIn", href: "https://linkedin.com" },
  { label: "X", href: "https://x.com" },
  { label: "YouTube", href: "https://youtube.com" },
] as const;

const PLATFORM_LINKS = [
  { label: "Browse Courses", href: "/courses" },
  { label: "AI Intelligence Engine", href: "/#features" },
  { label: "Verify a Certificate", href: "/#verify" },
  { label: "Pricing & Plans", href: "/#pricing" },
  { label: "Student & Instructor Login", href: "/login" },
] as const;

const SOLUTION_LINKS = [
  { label: "For Students", href: "/#courses" },
  { label: "For Instructors", href: "/register" },
  { label: "For Training Institutes", href: "/#cta" },
  { label: "Payment Gateways", href: "/#pricing" },
] as const;

const RESOURCE_LINKS = [
  { label: "About Team_Derivatives", href: "/about-us" },
  { label: "System Architecture", href: "/#features" },
  { label: "Accessibility (WCAG AA)", href: "/about-us" },
  { label: "Privacy Policy", href: "/about-us" },
  { label: "Terms of Service", href: "/about-us" },
] as const;

export function Footer() {
  return (
    <footer
      id="about"
      className="w-full bg-[#09090b] text-[#f4f4f5]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-6 pt-16 pb-8 lg:px-16">
        {/* Top 4 Columns */}
        <div className="grid grid-cols-1 gap-10 border-b border-[#27272a] pb-10 md:grid-cols-2 lg:grid-cols-[400px_1fr_1fr_1fr]">
          {/* Brand & Contact */}
          <div className="flex flex-col gap-3.5">
            <Link
              href="/"
              className="font-heading text-[20px] font-extrabold text-[#f4f4f5]"
            >
              Scholarly
            </Link>
            <p className="max-w-[340px] text-[13px] leading-[20px] text-[#a1a1aa]">
              AI-first Learning Management &amp; Assessment Platform built in
              TypeScript by Team_Derivatives.
            </p>
            <div className="max-w-[360px] font-mono text-[11px] leading-[18px] text-[#a1a1aa]">
              <p>hello@scholarly.edu.bd &nbsp;·&nbsp; +880 1711-004820</p>
              <p>
                Level 6, House 14, Road 11, Banani, Dhaka 1213, Bangladesh &amp;
                Global
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-[4px] border border-[#27272a] px-2.5 py-[5px] text-[11px] font-medium text-[#a1a1aa] transition-colors hover:border-[#3f3f46] hover:text-[#f4f4f5]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          {/* Platform */}
          <div className="flex flex-col gap-3 text-[13px]">
            <p className="font-heading font-bold text-[#f4f4f5]">Platform</p>
            {PLATFORM_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-[#a1a1aa] transition-colors hover:text-[#f4f4f5]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Solutions */}
          <div className="flex flex-col gap-3 text-[13px]">
            <p className="font-heading font-bold text-[#f4f4f5]">Solutions</p>
            {SOLUTION_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-[#a1a1aa] transition-colors hover:text-[#f4f4f5]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Resources & Legal */}
          <div className="flex flex-col gap-3 text-[13px]">
            <p className="font-heading font-bold text-[#f4f4f5]">
              Resources &amp; Legal
            </p>
            {RESOURCE_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-[#a1a1aa] transition-colors hover:text-[#f4f4f5]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Legal Bar */}
        <div className="flex flex-col justify-between gap-3 text-[#a1a1aa] sm:flex-row sm:items-center">
          <p className="text-[12px]">
            © 2026 Scholarly by Team_Derivatives. All rights reserved.
          </p>
          <p className="font-mono text-[11px]">
            TypeScript · Next.js · Express · Prisma · WCAG 2.1 AA Compliant
          </p>
        </div>

        {/* Monumental Wordmark */}
        <div className="overflow-hidden pt-2">
          <p
            aria-hidden="true"
            className="text-center font-heading text-[clamp(3.25rem,10vw,9rem)] leading-none font-extrabold tracking-[0.04em] text-[#a1a1aa] select-none"
          >
            SCHOLARLY
          </p>
        </div>
      </div>
    </footer>
  );
}
