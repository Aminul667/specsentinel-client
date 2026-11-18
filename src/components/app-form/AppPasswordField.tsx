"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { AppInputField } from "./AppInputField";

type AppPasswordFieldProps = Omit<React.ComponentProps<typeof AppInputField>, "type" | "endSlot">;

/** Password input with a button to show or hide what's typed. */
export function AppPasswordField(props: AppPasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide password" : "Show password";

  return (
    <AppInputField
      {...props}
      type={visible ? "text" : "password"}
      // Stops browsers offering to autocorrect the visible password
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      endSlot={(inputId) => (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={action}
          aria-controls={inputId}
          aria-pressed={visible}
          title={action}
          onClick={() => setVisible((current) => !current)}
          className="text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </Button>
      )}
    />
  );
}
