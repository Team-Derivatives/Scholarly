export interface StudentCertificate {
  id: string;
  studentId: string;
  courseId: string;
  certificateUrl: string;
  verificationCode: string;
  issuedAt: string;
  course: {
    id: string;
    title: string;
    instructor?: { name: string } | null;
  };
}

export interface VerifiedCertificate {
  id: string;
  verificationCode: string;
  issuedAt: string;
  certificateUrl: string;
  student: { name: string };
  course: {
    title: string;
    instructor?: { name: string } | null;
  };
}
