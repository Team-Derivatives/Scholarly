import { TESTIMONIALS } from "./home.data";

export function TestimonialsSection() {
  return (
    <section
      aria-labelledby="testimonials-heading"
      className="w-full bg-card"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-6 py-16 lg:px-16 lg:py-[88px]">
        <h2
          id="testimonials-heading"
          className="max-w-[640px] font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px]"
        >
          Trusted by learners, educators, and training teams.
        </h2>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="flex min-h-[320px] flex-col justify-between gap-6 rounded-[12px] border border-border bg-background p-6"
            >
              <div className="flex flex-col gap-2">
                <span
                  aria-hidden="true"
                  className="font-heading text-[42px] leading-[34px] font-extrabold text-primary"
                >
                  &ldquo;
                </span>
                <p className="text-[14px] leading-[22px] text-foreground">
                  {item.quote}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2.5 border-t border-border pt-3.5">
                <p className="font-heading text-[15px] font-bold text-foreground">
                  {item.name}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {item.role}
                </p>
                <span className="rounded-[4px] bg-accent px-2.5 py-1 font-mono text-[10px] font-medium text-accent-foreground">
                  {item.tag}
                </span>
              </div>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
