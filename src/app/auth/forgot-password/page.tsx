import ForgotPasswordForm from "@/components/forms/ForgotPassword";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function Page() {
  return (
    <div className="w-full flex justify-center">
      <ForgotPasswordForm />
    </div>
  );
}
