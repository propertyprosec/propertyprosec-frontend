"use client";

import React from "react";
import GoogleIcon from "@/components/icons/Google";
import { useGoogleLogin } from "@react-oauth/google";
import { useLocalGoogleAuth } from "@/hooks/useLocalGoogleAuth";
import CustomButton from "./CustomButton";
import Spinner from "../misc/Spinner";

interface Props {
  text: string;
}
const GoogleButton = (props: Props) => {
  const { handleError, handleSuccess, loading } = useLocalGoogleAuth();

  const login = useGoogleLogin({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  if (loading) {
    return <Spinner />;
  }

  return (
    <CustomButton
      variant="outline"
      className="w-full h-11 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium shadow-xs flex items-center justify-center gap-2.5"
      onClick={() => login()}
      type="button"
    >
      <GoogleIcon className="h-4 w-4 shrink-0" />
      <span>{props.text}</span>
    </CustomButton>
  );
};

export default GoogleButton;
