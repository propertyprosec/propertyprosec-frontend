import RegisterForm from "@/components/forms/Register";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up",
};

export default function Page() {
  return (
    <div className="w-full flex justify-center">
      <RegisterForm />
    </div>
  );
}
