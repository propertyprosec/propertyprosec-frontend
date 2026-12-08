import { cn } from "@/lib/utils";
import React from "react";
import { Dialog, DialogContent, DialogClose, DialogTitle } from "../ui/dialog";
import { X } from "lucide-react";

interface Props {
  isShown: boolean;
  setIsShown: React.Dispatch<React.SetStateAction<boolean>>;
  contentClass?: string;
  children: React.ReactNode;
  title: string;
  description?: string;
  hideTitle?: boolean;
}

const CustomModal = (props: Props) => {
  return (
    <Dialog open={props.isShown} onOpenChange={props.setIsShown} modal>
      <DialogContent
        hideClose
        aria-describedby={undefined}
        className={cn(
          "flex max-h-[calc(100vh-48px)] w-[calc(100vw-24px)] max-w-lg flex-col gap-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-0 shadow-xl outline-none",
          props.contentClass
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <DialogTitle
              className={
                props.hideTitle
                  ? "sr-only"
                  : "text-base font-semibold leading-snug text-gray-900"
              }
            >
              {props.title}
            </DialogTitle>
            {props.description && !props.hideTitle && (
              <p className="mt-0.5 text-sm text-gray-500">
                {props.description}
              </p>
            )}
          </div>
          <DialogClose
            aria-label="Close"
            className="-mr-1.5 -mt-1 shrink-0 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X className="h-4 w-4" />
          </DialogClose>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {props.children}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomModal;
