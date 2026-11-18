"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
}

export function SearchInput({ className, value, onClear, onChange, ...props }: SearchInputProps) {
  return (
    <div className={cn("relative flex items-center w-full", className)}>
      <Search className="absolute left-3 h-4 w-4 text-ink-muted pointer-events-none" />
      <Input
        value={value}
        onChange={onChange}
        className="pl-9 pr-8 bg-[#F7F8F6] border-border text-xs focus:bg-white transition-all rounded-lg h-9"
        {...props}
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-2.5 p-0.5 rounded-full hover:bg-muted text-ink-muted hover:text-ink-primary"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
