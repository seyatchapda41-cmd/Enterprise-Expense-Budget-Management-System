export type Role = "admin" | "employee";
export type ClaimStatus = "draft" | "submitted" | "approved" | "rejected" | "paid";

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  departmentId: string | null;
  departmentName: string | null;
};
