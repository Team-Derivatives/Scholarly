import { DashboardHeader } from "@/components/layouts/dashboard";

export default function StudentDashboardPage() {
  return (
    <>
      <DashboardHeader title="Student Overview" badge="Portal" />
      <main className="flex-1 px-4 py-5 sm:px-7 sm:py-6">
        <p className="text-sm text-muted-foreground">
          Your enrolled courses, completion progress, quiz trends, and study
          recommendations.
        </p>
      </main>
    </>
  );
}
