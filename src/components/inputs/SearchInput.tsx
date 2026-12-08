import React from "react";
import SearchIcon from "../icons/Search";
import { Input } from "../ui/input";
import { cn } from "@/lib/utils";
import ErrorMessage from "../misc/ErrorMessage";

interface Props {
  errorMessage?: string;
  placeholder?: string;
  wrapperClass?: string;
  inputClass?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyPress?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

const SearchInput = ({
  errorMessage, 
  placeholder,
  wrapperClass,
  inputClass,
  value,
  onChange,
  onKeyPress,
}: Props) => {
  return (
    <div className={cn(wrapperClass, "relative")}>
      <span className="absolute inset-y-0 start-3.5 flex items-center pointer-events-none text-gray-400">
        <SearchIcon />
      </span>

      <label htmlFor="Search" className="sr-only">
        Search
      </label>

      <Input
        type="text"
        id="Search"
        placeholder={placeholder || "Search for..."}
        className={cn(
          "w-full rounded-lg border-gray-300 pl-10 pr-4 h-11 text-sm bg-white shadow-sm",
          inputClass
        )}
        value={value}
        onChange={onChange}
        onKeyPress={onKeyPress}
      />
      {errorMessage && <ErrorMessage errorMessage={errorMessage} />}
    </div>
  );
};

export default SearchInput;
