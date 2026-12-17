import { Spinner } from "@/components/ui/spinner";

export default function InstructorLoading() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
      <Spinner className="text-primary">Loading instructor studio...</Spinner>
    </div>
  );
}
