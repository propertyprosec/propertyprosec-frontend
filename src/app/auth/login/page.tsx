import LoginForm from "@/components/forms/Login";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login",
};

export default function Page() {
  return (
    <div className="w-full flex justify-center">
      <LoginForm />
    </div>
  );
}
