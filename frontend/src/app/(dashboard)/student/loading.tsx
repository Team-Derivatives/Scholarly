import { Spinner } from "@/components/ui/spinner";

export default function StudentLoading() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
      <Spinner className="text-primary">Loading student portal...</Spinner>
    </div>
  );
}
