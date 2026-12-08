import React from "react";

interface Props {
  text?: string;
}
const Divider = (props: Props) => {
  return (
    <div className="flex items-center my-6">
      <span className="h-px flex-1 bg-gray-200"></span>
      <span className="shrink-0 px-4 text-xs font-medium uppercase tracking-wider text-gray-400">
        {props.text || "Or continue with"}
      </span>
      <span className="h-px flex-1 bg-gray-200"></span>
    </div>
  );
};

export default Divider;
