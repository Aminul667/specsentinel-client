"use client";

import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  useNotificationsGetNotificationSettings,
  useNotificationsUpdateNotificationSettings,
} from "@/api/generated/endpoints/notifications/notifications";
import type { Delivery, NotificationSettingsRead } from "@/api/generated/models";
import { AppForm, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRefreshNotifications } from "@/features/notifications/hooks/useRefreshNotifications";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { SettingsSection } from "./SettingsSection";

const DELIVERIES: { value: Delivery; label: string }[] = [
  { value: "immediately", label: "Immediately" },
  { value: "digest", label: "In a digest" },
  { value: "never", label: "Never" },
];
const KINDS = [
  { name: "mention", label: "Someone @mentions me" },
  { name: "reviewRequested", label: "I'm asked to review a version" },
  { name: "reviewDecided", label: "My version is approved or sent back" },
] as const;
const DIGEST_OPTIONS = [
  { value: "1", label: "Every hour" },
  { value: "4", label: "Every 4 hours" },
  { value: "24", label: "Once a day", description: "The default" },
];

const delivery = z.enum(["immediately", "digest", "never"]);
// Radios hold strings: the digest interval is sent as a number
const settingsForm = z.object({
  mention: delivery,
  reviewRequested: delivery,
  reviewDecided: delivery,
  digestHours: z.enum(["1", "4", "24"]),
});

/** How you get each kind of notification by email (they always show in the app). */
export function NotificationsSection() {
  const settings = useNotificationsGetNotificationSettings();
  const update = useNotificationsUpdateNotificationSettings();
  const refresh = useRefreshNotifications();

  return (
    <section id="notifications" className="scroll-mt-20">
      <SettingsSection
        title="Email notifications"
        description="Everything also shows under the bell in the app. Invitations are always emailed: the email has the link to accept."
      >
        {settings.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : settings.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(settings.error, "Couldn't load your notification settings.")}
          </p>
        ) : (
          <AppForm
            schema={settingsForm}
            defaultValues={{ ...settings.data, digestHours: String(settings.data.digestHours) as "1" | "4" | "24" }}
            onSubmit={async (values, form) => {
              const data = {
                ...values,
                digestHours: Number(values.digestHours) as NotificationSettingsRead["digestHours"],
              };
              const saved = await update.mutateAsync({ data });
              form.reset({ ...saved, digestHours: String(saved.digestHours) as "1" | "4" | "24" });
              await refresh();
              toast.success("Notification settings saved");
            }}
          >
            <DeliveryTable />
            <AppRadioCardsField
              name="digestHours"
              label="Send my digest"
              options={DIGEST_OPTIONS}
              className="sm:grid-cols-3"
            />
            <AppSubmitButton className="justify-self-start">Save</AppSubmitButton>
          </AppForm>
        )}
      </SettingsSection>
    </section>
  );
}

/** One row per kind, one radio per way of being emailed. */
function DeliveryTable() {
  return (
    <div className="grid gap-1">
      <p className="text-sm font-medium" id="email-me-when">
        Email me when…
      </p>
      <div role="table" aria-labelledby="email-me-when" className="grid rounded-lg border">
        <div
          role="row"
          className="grid grid-cols-[1fr_repeat(3,4.5rem)] gap-2 border-b px-3 py-2 sm:grid-cols-[1fr_repeat(3,6.5rem)]"
        >
          <span role="columnheader" className="sr-only">
            Notification
          </span>
          {DELIVERIES.map((option) => (
            <span key={option.value} role="columnheader" className="text-center text-xs text-muted-foreground">
              {option.label}
            </span>
          ))}
        </div>
        {KINDS.map((kind) => (
          <DeliveryRow key={kind.name} name={kind.name} label={kind.label} />
        ))}
      </div>
    </div>
  );
}

function DeliveryRow({ name, label }: { name: string; label: string }) {
  const { control } = useFormContext();
  const { field } = useController({ name, control });
  const id = useId();
  return (
    <RadioGroup
      role="row"
      aria-labelledby={id}
      orientation="horizontal"
      value={typeof field.value === "string" ? field.value : ""}
      onValueChange={field.onChange}
      className="grid grid-cols-[1fr_repeat(3,4.5rem)] items-center gap-2 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[1fr_repeat(3,6.5rem)]"
    >
      <span id={id} role="rowheader" className="text-sm">
        {label}
      </span>
      {DELIVERIES.map((option) => (
        <span key={option.value} role="cell" className="grid place-items-center">
          <RadioGroupItem value={option.value} aria-label={`${option.label}: ${label}`} />
        </span>
      ))}
    </RadioGroup>
  );
}
