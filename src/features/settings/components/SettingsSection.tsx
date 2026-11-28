import type { SettingsSectionId } from "@/components/app-shell/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** One block on the settings page: title, short explanation, then its content. */
export function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  /** Its anchor (/settings#id), linked from the sidebar; it scrolls clear of the top bar. */
  id: SettingsSectionId;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
