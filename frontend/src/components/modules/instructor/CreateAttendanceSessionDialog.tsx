"use client";

import { format } from "date-fns";
import { useState } from "react";
import { DatePicker } from "@/components/common";
import { InstructorAvatar } from "@/components/modules/courses/PublicCourseCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateAttendanceSession } from "@/hooks/attendance.hooks";
import {
  useCourseEnrollments,
  useCourseModules,
} from "@/hooks/instructor.hooks";
import { cn } from "@/lib/utils";
import type { AttendanceStatus } from "@/types/attendance.types";

const STATUS_BUTTONS: Array<{
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: "PRESENT",
    label: "Present",
    activeClass: "border-success bg-success/12 text-success font-semibold",
  },
  {
    value: "LATE",
    label: "Late",
    activeClass: "border-warning bg-warning/12 text-warning font-semibold",
  },
  {
    value: "ABSENT",
    label: "Absent",
    activeClass:
      "border-destructive/60 bg-destructive/10 text-destructive font-semibold",
  },
];

interface CreateAttendanceSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  courseTitle: string;
  onCreated?: (sessionId: string) => void;
}

export function CreateAttendanceSessionDialog({
  open,
  onOpenChange,
  courseId,
  courseTitle,
  onCreated,
}: CreateAttendanceSessionDialogProps) {
  const createMutation = useCreateAttendanceSession(courseId);
  const modulesQuery = useCourseModules(open ? courseId : "");
  const enrollmentsQuery = useCourseEnrollments(open ? courseId : "", {
    limit: 50,
  });

  const [title, setTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd"),
  );
  const [lessonId, setLessonId] = useState("NONE");
  const [defaultStatus, setDefaultStatus] =
    useState<AttendanceStatus>("PRESENT");
  const [overrides, setOverrides] = useState<Record<string, AttendanceStatus>>(
    {},
  );
  const [dateError, setDateError] = useState<string | null>(null);

  const modules = modulesQuery.data?.data ?? [];
  const lessonOptions = modules.flatMap((mod) =>
    (mod.lessons ?? []).map((lesson) => ({
      id: lesson.id,
      label: `${mod.title} · ${lesson.title}`,
    })),
  );

  // Backend rejects records for CANCELLED/PENDING enrollments.
  const eligibleStudents = (enrollmentsQuery.data?.data ?? []).filter(
    (e) => e.status === "ACTIVE" || e.status === "COMPLETED",
  );

  const selectedLessonLabel =
    lessonId === "NONE"
      ? "No linked lesson"
      : (lessonOptions.find((l) => l.id === lessonId)?.label ??
        "No linked lesson");

  const resetForm = () => {
    setTitle("");
    setSessionDate(format(new Date(), "yyyy-MM-dd"));
    setLessonId("NONE");
    setDefaultStatus("PRESENT");
    setOverrides({});
    setDateError(null);
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    setDefaultStatus(status);
    setOverrides({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionDate) {
      setDateError("Please choose a session date.");
      return;
    }
    setDateError(null);

    const records = eligibleStudents.map((enrollment) => ({
      studentId: enrollment.student.id,
      status: overrides[enrollment.student.id] ?? defaultStatus,
    }));

    createMutation.mutate(
      {
        sessionDate: `${sessionDate}T12:00:00.000Z`,
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(lessonId !== "NONE" ? { lessonId } : {}),
        ...(records.length > 0 ? { records } : {}),
      },
      {
        onSuccess: (res) => {
          const createdId = res.data?.id;
          resetForm();
          onOpenChange(false);
          if (createdId) onCreated?.(createdId);
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-[18px]">
            New Attendance Session
          </DialogTitle>
          <DialogDescription>
            Record roll call for{" "}
            <span className="font-medium text-foreground">{courseTitle}</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="att-session-title">
                Session title (optional)
              </Label>
              <Input
                id="att-session-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Week 4 Live Lab"
                maxLength={255}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="att-session-date">Session date</Label>
              <DatePicker
                id="att-session-date"
                value={sessionDate}
                onChange={(nextDate) => {
                  setSessionDate(nextDate);
                  if (dateError) setDateError(null);
                }}
                className="h-9 w-full"
              />
              {dateError ? (
                <p className="text-[12px] text-destructive">{dateError}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="att-session-lesson">
              Linked lesson (optional)
            </Label>
            <Select
              value={lessonId}
              onValueChange={(value) => {
                if (value !== null) setLessonId(value);
              }}
            >
              <SelectTrigger id="att-session-lesson" className="h-9 w-full">
                <SelectValue>{selectedLessonLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">No linked lesson</SelectItem>
                {lessonOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Bulk Roll Call */}
          <div className="space-y-2.5 rounded-[10px] border border-border bg-background/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-foreground">
                Student Roster ({eligibleStudents.length})
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkAll("PRESENT")}
                  className="h-7 rounded-[6px] px-2.5 text-[11.5px]"
                >
                  Mark All Present
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkAll("ABSENT")}
                  className="h-7 rounded-[6px] px-2.5 text-[11.5px]"
                >
                  Mark All Absent
                </Button>
              </div>
            </div>

            {enrollmentsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full rounded-[8px]" />
                <Skeleton className="h-10 w-full rounded-[8px]" />
                <Skeleton className="h-10 w-full rounded-[8px]" />
              </div>
            ) : eligibleStudents.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-muted-foreground">
                No active or completed students enrolled in this course yet. The
                session will be created with an empty roster.
              </p>
            ) : (
              <div className="max-h-[260px] divide-y divide-border overflow-y-auto rounded-[8px] border border-border bg-card">
                {eligibleStudents.map((enrollment) => {
                  const student = enrollment.student;
                  const currentStatus =
                    overrides[student.id] ?? defaultStatus;
                  return (
                    <div
                      key={student.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <InstructorAvatar
                          name={student.name}
                          image={student.image}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-semibold text-foreground">
                            {student.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {student.email}
                          </p>
                        </div>
                      </div>

                      <div
                        role="group"
                        aria-label={`Attendance for ${student.name}`}
                        className="flex items-center gap-1"
                      >
                        {STATUS_BUTTONS.map((btn) => {
                          const active = currentStatus === btn.value;
                          return (
                            <button
                              key={btn.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                setOverrides((prev) => ({
                                  ...prev,
                                  [student.id]: btn.value,
                                }))
                              }
                              className={cn(
                                "cursor-pointer rounded-[6px] border px-2 py-1 text-[11px] transition-colors",
                                active
                                  ? btn.activeClass
                                  : "border-border bg-background font-medium text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {createMutation.isPending ? "Saving..." : "Create Session"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
