import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="flex flex-1 flex-col bg-card">
      <div className="flex h-[68px] items-center justify-between border-b border-border px-7">
        <Skeleton className="h-6 w-36 rounded-md" />
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-48 rounded-[9px]" />
          <Skeleton className="size-[38px] rounded-[9px]" />
        </div>
      </div>
      <div className="space-y-4 p-7">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-[12px]" />
          ))}
        </div>
        <Skeleton className="h-[326px] rounded-[12px]" />
      </div>
    </div>
  );
}
