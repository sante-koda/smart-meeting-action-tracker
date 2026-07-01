import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex w-full file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "text-[var(--foreground)] text-base md:text-sm",
          "rounded-[var(--radius-btn)] border px-4 py-3 md:py-2 transition-all duration-200",
          "border-slate-200 bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100",
          "dark:border-[var(--border)] dark:bg-theme-dark-bgInput dark:focus:border-blue-500 dark:focus:shadow-[0_0_8px_rgba(59,130,246,0.4)] dark:focus:ring-0",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"
export { Input }
