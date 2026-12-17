import Image from "next/image";
import type { CoursePlateKey } from "./home.data";

function PlateSvg({
  src,
  className,
}: {
  src: string;
  className: string;
}) {
  return (
    <div className={className} aria-hidden="true">
      <Image src={src} alt="" fill className="object-fill" />
    </div>
  );
}

export function CoursePlateArt({ plateKey }: { plateKey: CoursePlateKey }) {
  return (
    <div className="relative aspect-[380/200] w-full overflow-hidden rounded-[8px] bg-[#09090b]">
      {plateKey === "ts-401" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-1.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            TS-401 // PRISMA SCHEMA
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-0.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-1.svg"
            className="absolute inset-[32%_62.11%_27%_8.95%]"
          />
          <p className="absolute top-[38%] left-[12.11%] font-mono text-[10px] text-[#2dd4bf]">
            model Course
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-2.svg"
            className="absolute inset-[48%_66.32%_51.5%_12.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-3.svg"
            className="absolute inset-[56%_69.47%_43.2%_12.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-4.svg"
            className="absolute inset-[63%_72.63%_36.2%_12.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-5.svg"
            className="absolute inset-[52.5%_40.53%_46.8%_37.89%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-6.svg"
            className="absolute inset-[36%_10%_31%_59.47%]"
          />
          <p className="absolute top-[46%] left-[63.68%] text-[10px] text-[#f4f4f5]">
            Next.js App Router
          </p>
          <p className="absolute top-[55.5%] left-[63.68%] text-[9px] text-[#14b8a6]">
            Prisma + Zod
          </p>
        </>
      ) : null}

      {plateKey === "ai-502" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-2.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            AI-502 // MULTI-LLM RAG
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-7.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-8.svg"
            className="absolute inset-[43%_73.16%_35%_15.26%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-9.svg"
            className="absolute top-1/4 right-[45.26%] bottom-[57%] left-[45.26%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-10.svg"
            className="absolute inset-[64%_45.26%_18%_45.26%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-11.svg"
            className="absolute inset-[43%_15.26%_35%_73.16%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-12.svg"
            className="absolute inset-[36.5%_54.47%_51%_26.32%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-13.svg"
            className="absolute inset-[59%_54.47%_29.5%_26.32%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-14.svg"
            className="absolute inset-[36.5%_26.32%_51%_54.47%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-15.svg"
            className="absolute inset-[59%_26.32%_29.5%_54.47%]"
          />
        </>
      ) : null}

      {plateKey === "da-304" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-2.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            DA-304 // RECHARTS TRACE
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-0.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-16.svg"
            className="absolute inset-[79%_11.58%_20.5%_12.63%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-17.svg"
            className="absolute inset-[57%_75.79%_21%_16.84%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-18.svg"
            className="absolute inset-[44%_63.16%_21%_29.47%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-19.svg"
            className="absolute inset-[32%_50.53%_21%_42.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-20.svg"
            className="absolute inset-[48%_37.89%_21%_54.74%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-21.svg"
            className="absolute inset-[27%_25.26%_21%_67.37%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-22.svg"
            className="absolute inset-[20%_16.32%_48%_20.53%]"
          />
        </>
      ) : null}

      {plateKey === "ux-210" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-1.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            UX-210 // WCAG 2.1 AA
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-0.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-23.svg"
            className="absolute inset-[31%_52.63%_21%_11.58%]"
          />
          <p className="absolute top-[35%] left-[15.79%] text-[22px] leading-none font-bold text-[#f4f4f5]">
            Aa Bb
          </p>
          <p className="absolute top-[52.5%] left-[15.79%] text-[9px] text-[#a1a1aa]">
            Contrast 12.4:1 AA
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-24.svg"
            className="absolute inset-[63%_64.21%_27%_15.79%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-25.svg"
            className="absolute inset-[31%_12.63%_21%_51.58%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-26.svg"
            className="absolute inset-[31%_36.58%_21%_63.16%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-26.svg"
            className="absolute inset-[31%_24.74%_21%_75%]"
          />
        </>
      ) : null}

      {plateKey === "ops-412" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-2.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            OPS-412 // REDIS PUB/SUB
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-7.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-27.svg"
            className="absolute inset-[32%_70%_52%_10%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-27.svg"
            className="absolute inset-[57%_70%_27%_10%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-28.svg"
            className="absolute inset-[44%_36.84%_37%_41.05%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-29.svg"
            className="absolute inset-[44%_9.47%_37%_73.68%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-30.svg"
            className="absolute inset-[40%_26.32%_35%_30%]"
          />
        </>
      ) : null}

      {plateKey === "ts-208" ? (
        <>
          <PlateSvg
            src="/images/landing/courses/plate-bg-2.svg"
            className="absolute inset-0"
          />
          <p className="absolute top-[10%] left-[5.26%] font-mono text-[10px] text-[#2dd4bf]">
            TS-208 // ZOD CONTRACTS
          </p>
          <PlateSvg
            src="/images/landing/courses/vec-0.svg"
            className="absolute inset-[11%_5.79%_85%_92.11%]"
          />
          <PlateSvg
            src="/images/landing/courses/vec-31.svg"
            className="absolute inset-[32%_11.58%_22%_11.58%]"
          />
          <p className="absolute top-[40.5%] left-[16.84%] font-mono text-[11px] text-[#2dd4bf]">
            {"const QuizSchema = z.object({"}
          </p>
          <p className="absolute top-[51%] left-[20%] font-mono text-[10px] text-[#f4f4f5]">
            question: z.string().min(12),
          </p>
          <p className="absolute top-[60%] left-[20%] font-mono text-[10px] text-[#a1a1aa]">
            options: z.array(z.string())
          </p>
          <p className="absolute top-[67.5%] left-[16.84%] font-mono text-[11px] text-[#2dd4bf]">
            {"}); // 100% Runtime Safe"}
          </p>
        </>
      ) : null}
    </div>
  );
}
