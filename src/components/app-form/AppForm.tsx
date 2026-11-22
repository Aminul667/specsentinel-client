"use client";

import "@/lib/zod";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  type DefaultValues,
  type FieldValues,
  FormProvider,
  type Path,
  useForm,
  useFormState,
  type UseFormReturn,
} from "react-hook-form";
import type { z } from "zod";

import { ApiError } from "@/lib/api/fetcher";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";

type FormSchema = z.ZodType<FieldValues, FieldValues>;
type FormInput<S extends FormSchema> = z.input<S>;
type FormOutput<S extends FormSchema> = z.output<S>;
export type AppFormMethods<S extends FormSchema> = UseFormReturn<FormInput<S>, unknown, FormOutput<S>>;

type AppFormProps<S extends FormSchema> = {
  /** Usually a generated schema from `@/api/generated/zod`, optionally extended. */
  schema: S;
  defaultValues?: DefaultValues<FormInput<S>>;
  /** Throw (or let the API call throw) to show errors: they're mapped to fields. */
  onSubmit: (values: FormOutput<S>, form: AppFormMethods<S>) => unknown;
  children: React.ReactNode;
  className?: string;
  /** Told whenever the form gets (or loses) changes not yet saved, e.g. to warn before leaving. */
  onDirtyChange?: (dirty: boolean) => void;
};

/**
 * Form with browser-side validation (Zod) and server errors under their fields.
 *
 *   <AppForm schema={AuthLoginBody} onSubmit={(values) => login.mutateAsync({ data: values })}>
 *     <AppInputField name="email" label="Email" type="email" />
 *     <AppSubmitButton>Sign in</AppSubmitButton>
 *   </AppForm>
 */
export function AppForm<S extends FormSchema>({
  schema,
  defaultValues,
  onSubmit,
  children,
  className,
  onDirtyChange,
}: AppFormProps<S>) {
  const form = useForm<FormInput<S>, unknown, FormOutput<S>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    try {
      await onSubmit(values, form);
    } catch (error) {
      showServerErrors(form, error);
    }
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit} className={cn("grid gap-5", className)}>
        <FormServerError />
        {children}
        {onDirtyChange && <DirtyWatcher onDirtyChange={onDirtyChange} />}
      </form>
    </FormProvider>
  );
}

/** Put each API error under its field; anything else goes at the top of the form. */
function showServerErrors<S extends FormSchema>(form: AppFormMethods<S>, error: unknown) {
  const values: Record<string, unknown> = form.getValues();
  const unmatched: string[] = [];
  let focused = false;

  if (error instanceof ApiError) {
    for (const source of error.errorSources) {
      const name = source.path.split(" => ").join(".");
      const topLevel = name.split(".")[0] ?? "";
      if (name && topLevel in values) {
        form.setError(
          name as Path<FormInput<S>>,
          { type: "server", message: source.message },
          {
            shouldFocus: !focused,
          },
        );
        focused = true;
      } else if (source.message && source.message !== error.message) {
        unmatched.push(source.message);
      }
    }
  }

  if (!focused || unmatched.length > 0) {
    form.setError("root.server", {
      type: "server",
      message: unmatched[0] ?? getApiErrorMessage(error),
    });
  }
}

function FormServerError() {
  const { errors } = useFormState();
  const message = errors.root?.server?.message;
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

/** Reports the form's "has unsaved changes" state whenever it changes. */
function DirtyWatcher({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { isDirty } = useFormState();
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);
  return null;
}
