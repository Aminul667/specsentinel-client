"use client";

import { useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  useNotificationsGetNotificationSettings,
  useNotificationsUpdateNotificationSettings,
} from "@/api/generated/endpoints/notifications/notifications";
import type { NotificationSettingsRead } from "@/api/generated/models";
import { AppForm, AppRadioCardsField, AppSubmitButton } from "@/components/app-form";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefreshNotifications } from "@/features/notifications/hooks/useRefreshNotifications";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { SettingsSection } from "./SettingsSection";

const MENTION_OPTIONS = [
  { value: "immediately", label: "Immediately", description: "An email for each mention." },
  { value: "digest", label: "In a digest", description: "One email with the mentions you haven't seen yet." },
  { value: "never", label: "Never", description: "Only under the bell." },
];
const DIGEST_OPTIONS = [
  { value: "1", label: "Every hour" },
  { value: "4", label: "Every 4 hours" },
  { value: "24", label: "Once a day" },
];

// Radios hold strings: the digest interval is sent as a number
const settingsForm = z.object({
  mention: z.enum(["immediately", "digest", "never"]),
  digestHours: z.enum(["1", "4", "24"]),
});
type SettingsForm = z.infer<typeof settingsForm>;

const toForm = (settings: NotificationSettingsRead): SettingsForm => ({
  mention: settings.mention,
  digestHours: String(settings.digestHours) as SettingsForm["digestHours"],
});

/** How you get mention emails. Everything else is emailed straight away. */
export function NotificationsSection() {
  const settings = useNotificationsGetNotificationSettings();
  const update = useNotificationsUpdateNotificationSettings();
  const refresh = useRefreshNotifications();

  return (
    <section id="notifications" className="scroll-mt-20">
      <SettingsSection
        title="Mention emails"
        description="When someone @mentions you in a comment. Review requests, decisions and invitations are always emailed straight away, and everything also shows under the bell."
      >
        {settings.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : settings.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(settings.error, "Couldn't load your notification settings.")}
          </p>
        ) : (
          <AppForm
            schema={settingsForm}
            defaultValues={toForm(settings.data)}
            onSubmit={async (values, form) => {
              const saved = await update.mutateAsync({
                data: { mention: values.mention, digestHours: Number(values.digestHours) as 1 | 4 | 24 },
              });
              form.reset(toForm(saved));
              await refresh();
              toast.success("Mention emails saved");
            }}
          >
            <AppRadioCardsField name="mention" label="Email me" options={MENTION_OPTIONS} className="sm:grid-cols-3" />
            <DigestInterval />
            <AppSubmitButton className="justify-self-start">Save</AppSubmitButton>
          </AppForm>
        )}
      </SettingsSection>
    </section>
  );
}

/** How often the digest comes: asked only when mentions go in a digest. */
function DigestInterval() {
  const mention = useWatch<SettingsForm, "mention">({ name: "mention" });
  if (mention !== "digest") return null;
  return (
    <AppRadioCardsField
      name="digestHours"
      label="Send the digest"
      options={DIGEST_OPTIONS}
      className="sm:grid-cols-3"
    />
  );
}
