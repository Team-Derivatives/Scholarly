import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">
        404 — Not Found
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button render={<Link href="/" />} nativeButton={false}>
          Go Home
        </Button>
        <Button
          variant="outline"
          render={<Link href="/courses" />}
          nativeButton={false}
        >
          Browse Courses
        </Button>
      </div>
    </div>
  );
}
