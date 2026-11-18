"use client";

import { LoaderCircle } from "lucide-react";
import { useFormState } from "react-hook-form";

import { Button } from "@/components/ui/button";

type AppSubmitButtonProps = Omit<React.ComponentProps<typeof Button>, "type">;

/** Submit button for AppForm: disabled with a spinner while submitting. */
export function AppSubmitButton({ children, disabled, ...props }: AppSubmitButtonProps) {
  const { isSubmitting } = useFormState();
  return (
    <Button type="submit" disabled={disabled || isSubmitting} {...props}>
      {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
