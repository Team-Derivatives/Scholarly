import { Spinner } from "@/components/ui/spinner";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center">
      <Spinner className="text-primary">Loading dashboard...</Spinner>
    </div>
  );
}
