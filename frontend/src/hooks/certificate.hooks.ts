import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  generateCertificate,
  getMyCertificates,
  verifyCertificate,
} from "@/api/certificate.api";
import { getAdminApiError } from "@/hooks/admin.hooks";

export const useMyCertificates = () => {
  return useQuery({
    queryKey: ["student", "certificates"],
    queryFn: getMyCertificates,
    retry: false,
  });
};

export const useGenerateCertificate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => generateCertificate(courseId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["student", "certificates"] });
      toast.success("Certificate Ready", {
        description:
          res.message || "Your certificate of completion has been generated.",
      });
    },
    onError: (error) => {
      toast.error("Could Not Generate Certificate", {
        description: getAdminApiError(
          error,
          "Complete the course before claiming a certificate.",
        ),
      });
    },
  });
};

export const useVerifyCertificate = (verificationCode: string) => {
  return useQuery({
    queryKey: ["certificates", "verify", verificationCode],
    queryFn: () => verifyCertificate(verificationCode),
    enabled: Boolean(verificationCode.trim()),
    retry: false,
  });
};
