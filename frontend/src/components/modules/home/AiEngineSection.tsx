"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AI_ENGINE_TABS,
  AI_QUIZ_DEFAULT_QUESTION,
  AI_QUIZ_OPTIONS,
  type AiTabKey,
} from "./home.data";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function AiEngineSection() {
  const [activeTab, setActiveTab] = useState<AiTabKey>("quiz");
  const [selectedOption, setSelectedOption] = useState<string>("A");
  const [isEditingQuestion, setIsEditingQuestion] = useState(false);
  const [questionText, setQuestionText] = useState(AI_QUIZ_DEFAULT_QUESTION);
  const [isPublished, setIsPublished] = useState(false);

  // Interactive demo state for tabs 2-6
  const [overrideScore, setOverrideScore] = useState(17);
  const [gradeApproved, setGradeApproved] = useState(false);
  const [completedPaths, setCompletedPaths] = useState<Record<string, boolean>>({
    step1: true,
  });
  const [tutorQuestion, setTutorQuestion] = useState(
    "Why does Socket.io need the Redis adapter across multiple API nodes?",
  );

  const currentTab =
    AI_ENGINE_TABS.find((t) => t.key === activeTab) ?? AI_ENGINE_TABS[0];

  const handlePublishQuiz = () => {
    setIsEditingQuestion(false);
    setIsPublished(true);
    toast.success("Quiz Question Published", {
      description:
        "Draft question approved and synced to Module 5 · Lesson 2.",
    });
  };

  return (
    <section
      id="features"
      aria-labelledby="ai-engine-heading"
      className="w-full border-y border-[#27272a] bg-[#09090b] text-[#f4f4f5]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-9 px-6 pt-16 pb-14 lg:px-16 lg:pt-[88px] lg:pb-[72px]">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h2
            id="ai-engine-heading"
            className="max-w-[560px] font-heading text-[32px] leading-[1.15] font-bold tracking-[-1.2px] text-[#f4f4f5] sm:text-[40px] sm:leading-[46px]"
          >
            AI built into every step
            <br />
            of the learning loop.
          </h2>

          <div className="flex w-fit items-center gap-2 rounded-[6px] border border-[#27272a] bg-[#111114] px-3.5 py-2">
            <Image
              src="/images/landing/telemetry-dot.svg"
              alt=""
              width={7}
              height={7}
              className="size-[7px] shrink-0"
            />
            <p className="font-mono text-[11px] font-medium text-[#a1a1aa]">
              Primary: Gemini 2.5 Flash · Fallback: OpenRouter · Redis Cache
            </p>
          </div>
        </div>

        {/* 6 Interactive Tabs */}
        <div
          role="tablist"
          aria-label="Scholarly AI Engine capabilities"
          className="flex w-full gap-6 overflow-x-auto border-b border-[#27272a] lg:gap-8"
        >
          {AI_ENGINE_TABS.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "cursor-pointer border-b-2 pb-3.5 text-[13px] whitespace-nowrap transition-colors",
                  active
                    ? "border-[#2dd4bf] font-semibold text-[#f4f4f5]"
                    : "border-transparent font-medium text-[#a1a1aa] hover:text-[#f4f4f5]",
                )}
              >
                {tab.tabLabel}
              </button>
            );
          })}
        </div>

        {/* Split Workbench */}
        <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:gap-12">
          {/* Left Feature Explanation */}
          <div className="flex w-full shrink-0 flex-col gap-4 lg:w-[460px]">
            <h3 className="font-heading text-[24px] leading-[1.3] font-bold tracking-[-0.52px] text-[#f4f4f5] sm:text-[26px] sm:leading-[34px]">
              {currentTab.headline}
            </h3>
            <p className="text-[14px] leading-[22px] text-[#a1a1aa]">
              {currentTab.description}
            </p>
            <ul className="space-y-2.5 pt-1">
              {currentTab.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-[13px] font-medium text-[#2dd4bf]"
                >
                  <span aria-hidden="true">✓</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Preview Card */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            className="flex w-full flex-1 flex-col gap-[18px] rounded-[12px] border border-[#27272a] bg-[#111114] px-5 py-6 sm:px-7"
          >
            {/* Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-[4px] bg-[#134e4a] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.6px] text-[#99f6e4]">
                {activeTab === "quiz" && isPublished
                  ? "PUBLISHED TO LESSON · MCQ"
                  : currentTab.badge}
              </span>
              <span className="font-mono text-[11px] text-[#a1a1aa]">
                {currentTab.meta}
              </span>
            </div>

            {/* Tab 1: Quiz Generation */}
            {activeTab === "quiz" ? (
              <>
                {isEditingQuestion ? (
                  <textarea
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    rows={2}
                    aria-label="Edit quiz question prompt"
                    className="w-full rounded-[8px] border border-[#2dd4bf] bg-[#09090b] p-3 font-heading text-[15px] font-semibold text-[#f4f4f5] outline-none"
                  />
                ) : (
                  <p className="font-heading text-[16px] leading-[24px] font-semibold text-[#f4f4f5] sm:text-[17px]">
                    {questionText}
                  </p>
                )}

                <div className="flex flex-col gap-2.5">
                  {AI_QUIZ_OPTIONS.map((option) => {
                    const isSelected = selectedOption === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedOption(option.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between rounded-[8px] border px-3.5 py-[11px] text-left transition-colors",
                          isSelected
                            ? "border-[#2dd4bf] bg-[#134e4a] font-semibold text-[#99f6e4]"
                            : "border-[#27272a] bg-[#09090b] font-normal text-[#a1a1aa] hover:border-[#3f3f46] hover:text-[#f4f4f5]",
                        )}
                      >
                        <span className="text-[13px]">{option.text}</span>
                        {option.isCorrect && isSelected ? (
                          <span className="font-mono text-[11px] font-bold text-[#2dd4bf]">
                            ✓ Correct
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditingQuestion((prev) => !prev)}
                    className="cursor-pointer rounded-[6px] border border-[#27272a] bg-[#18181b] px-3.5 py-[9px] text-[12px] font-medium text-[#f4f4f5] transition-colors hover:border-[#3f3f46]"
                  >
                    {isEditingQuestion ? "Save Draft" : "Edit Question"}
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishQuiz}
                    className="cursor-pointer rounded-[6px] bg-[#2dd4bf] px-4 py-[9px] text-[12px] font-semibold text-[#09090b] transition-opacity hover:opacity-90"
                  >
                    {isPublished ? "Published ✓" : "Approve & Publish"}
                  </button>
                </div>
              </>
            ) : null}

            {/* Tab 2: AI-Assisted Grading */}
            {activeTab === "grading" ? (
              <div className="space-y-4">
                <div className="rounded-[8px] border border-[#27272a] bg-[#09090b] p-3.5">
                  <p className="font-mono text-[10px] tracking-[0.6px] text-[#a1a1aa] uppercase">
                    STUDENT RESPONSE · NAFIS RAHMAN
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[20px] text-[#f4f4f5]">
                    &ldquo;Using Prisma transactions ensures order creation,
                    payment initialization, and enrollment unlocking commit
                    atomically without partial state.&rdquo;
                  </p>
                </div>

                <div className="flex flex-col gap-2 rounded-[8px] border border-[#2dd4bf]/40 bg-[#134e4a]/40 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#99f6e4]">
                      AI Suggested Score: 17 / 20
                    </span>
                    <span className="font-mono text-[12px] font-bold text-[#2dd4bf]">
                      Final: {overrideScore} / 20
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={overrideScore}
                    onChange={(e) => {
                      setOverrideScore(Number(e.target.value));
                      setGradeApproved(false);
                    }}
                    aria-label="Instructor override score"
                    className="accent-[#2dd4bf]"
                  />
                  <p className="text-[12px] text-[#a1a1aa]">
                    Strong grasp of ACID boundaries; deduct 3 pts for omitting
                    idempotencyKey replay protection.
                  </p>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setOverrideScore(17);
                      setGradeApproved(false);
                    }}
                    className="cursor-pointer rounded-[6px] border border-[#27272a] bg-[#18181b] px-3.5 py-[9px] text-[12px] font-medium text-[#f4f4f5]"
                  >
                    Reset to AI Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGradeApproved(true);
                      toast.success("Grade Released", {
                        description: `Published ${overrideScore}/20 with rubric feedback.`,
                      });
                    }}
                    className="cursor-pointer rounded-[6px] bg-[#2dd4bf] px-4 py-[9px] text-[12px] font-semibold text-[#09090b]"
                  >
                    {gradeApproved ? "Approved & Sent ✓" : "Approve Grade"}
                  </button>
                </div>
              </div>
            ) : null}

            {/* Tab 3: Learning Gap Detection */}
            {activeTab === "gaps" ? (
              <div className="space-y-3">
                {[
                  { topic: "Redis Pub/Sub & Room Scaling", score: 88 },
                  { topic: "Prisma Interactive Transactions", score: 76 },
                  { topic: "Zod Discriminated Unions", score: 52 },
                  { topic: "JWT Rotation & Session Revocation", score: 44 },
                ].map((item) => (
                  <div
                    key={item.topic}
                    className="rounded-[8px] border border-[#27272a] bg-[#09090b] p-3"
                  >
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[#f4f4f5]">
                        {item.topic}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[12px] font-bold",
                          item.score < 60
                            ? "text-amber-400"
                            : "text-[#2dd4bf]",
                        )}
                      >
                        {item.score}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#18181b]">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          item.score < 60 ? "bg-amber-400" : "bg-[#2dd4bf]",
                        )}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Tab 4: Lesson Summarization */}
            {activeTab === "summaries" ? (
              <div className="space-y-3">
                <p className="font-heading text-[16px] font-semibold text-[#f4f4f5]">
                  Lesson 2.4 Summary — Webhook Idempotency &amp; Payment State
                </p>
                <div className="space-y-2 rounded-[8px] border border-[#27272a] bg-[#09090b] p-4 text-[13px] leading-[20px] text-[#a1a1aa]">
                  <p>• Verify HMAC gateway signature before parsing payload.</p>
                  <p>
                    • Enforce unique{" "}
                    <code className="font-mono text-[#2dd4bf]">
                      idempotencyKey
                    </code>{" "}
                    on orders to block duplicate charges.
                  </p>
                  <p>
                    • Transition{" "}
                    <code className="font-mono text-[#2dd4bf]">
                      payments → SUCCESS
                    </code>{" "}
                    and activate enrollment inside one transaction.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Tab 5: Personalized Paths */}
            {activeTab === "paths" ? (
              <div className="space-y-2.5">
                {[
                  {
                    id: "step1",
                    title: "1. Review JWT Rotation & Refresh Cookies",
                    meta: "12 min · Closes 44% gap",
                  },
                  {
                    id: "step2",
                    title: "2. Practice Zod Schema Contracts Quiz",
                    meta: "5 questions · Closes 52% gap",
                  },
                  {
                    id: "step3",
                    title: "3. Build Idempotent Stripe Webhook Handler",
                    meta: "Assignment · Module 6",
                  },
                ].map((step) => {
                  const done = Boolean(completedPaths[step.id]);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() =>
                        setCompletedPaths((prev) => ({
                          ...prev,
                          [step.id]: !prev[step.id],
                        }))
                      }
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-[8px] border px-3.5 py-3 text-left transition-colors",
                        done
                          ? "border-[#2dd4bf] bg-[#134e4a]/60 text-[#99f6e4]"
                          : "border-[#27272a] bg-[#09090b] text-[#f4f4f5]",
                      )}
                    >
                      <div>
                        <p className="text-[13px] font-medium">{step.title}</p>
                        <p className="font-mono text-[11px] text-[#a1a1aa]">
                          {step.meta}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#2dd4bf]">
                        {done ? "✓ Done" : "Start →"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Tab 6: 24/7 AI Learning Assistant */}
            {activeTab === "assistant" ? (
              <div className="space-y-3">
                <div className="rounded-[8px] border border-[#27272a] bg-[#09090b] p-3">
                  <p className="font-mono text-[10px] text-[#a1a1aa] uppercase">
                    STUDENT PROMPT
                  </p>
                  <p className="mt-1 text-[13px] text-[#f4f4f5]">
                    {tutorQuestion}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#2dd4bf]/40 bg-[#134e4a]/35 p-3.5">
                  <p className="font-mono text-[10px] text-[#2dd4bf] uppercase">
                    GROUNDED AI TUTOR · LESSON 5.2
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[20px] text-[#f4f4f5]">
                    Each Node instance keeps Socket.io room state in memory.
                    Attaching the Redis Pub/Sub adapter broadcasts room events
                    across instances so notifications and tutor streams reach
                    every connected client.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Why does Socket.io need the Redis adapter across multiple API nodes?",
                    "How does Scholarly prevent AI grading hallucinations?",
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setTutorQuestion(prompt)}
                      className="cursor-pointer rounded-[4px] border border-[#27272a] bg-[#18181b] px-2.5 py-1 text-[11px] text-[#a1a1aa] hover:text-[#f4f4f5]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>
        </div>

        {/* Human-in-the-Loop Colophon */}
        <div className="border-t border-[#27272a] pt-5">
          <p className="text-[13px] font-medium text-[#a1a1aa]">
            Human-in-the-Loop Guarantee: AI assists, humans decide. No
            AI-generated quiz or rubric score reaches a student without
            instructor confirmation.
          </p>
        </div>
      </div>
    </section>
  );
}
