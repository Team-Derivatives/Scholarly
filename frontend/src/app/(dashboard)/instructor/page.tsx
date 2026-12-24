import { DashboardHeader } from "@/components/layouts/dashboard";

export default function InstructorDashboardPage() {
  return (
    <>
      <DashboardHeader title="Instructor Overview" badge="Studio" />
      <main className="flex-1 px-4 py-5 sm:px-7 sm:py-6">
        <p className="text-sm text-muted-foreground">
          Course revenue, active enrollments, grading queue, and attendance
          metrics.
        </p>
      </main>
    </>
  );
}
