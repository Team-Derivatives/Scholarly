import { Spinner } from "@/components/ui/spinner";

export default function AdminLoading() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
      <Spinner className="text-primary">Loading admin workspace...</Spinner>
    </div>
  );
}
