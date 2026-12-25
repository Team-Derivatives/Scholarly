import apiClient from "@/lib/apiClient";
import type {
  StudentCertificate,
  VerifiedCertificate,
} from "@/types/certificate.types";
import type { ApiResponse } from "@/types/common.types";

export const getMyCertificates = async (): Promise<
  ApiResponse<StudentCertificate[]>
> => {
  return apiClient("/certificates/my", {
    method: "GET",
  });
};

export const generateCertificate = async (
  courseId: string,
): Promise<ApiResponse<StudentCertificate>> => {
  return apiClient(`/courses/${courseId}/certificates`, {
    method: "POST",
  });
};

export const verifyCertificate = async (
  verificationCode: string,
): Promise<ApiResponse<VerifiedCertificate>> => {
  return apiClient(
    `/certificates/verify/${encodeURIComponent(verificationCode)}`,
    {
      method: "GET",
    },
  );
};
