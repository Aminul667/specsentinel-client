"use client";

import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { useHealthHealth } from "@/api/generated/endpoints/health/health";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { env } from "@/env";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

/** Calls the backend through the generated API layer to show it's connected. */
export function ApiStatusCard() {
  const health = useHealthHealth({ query: { retry: false } });

  const status = health.isPending
    ? { label: "Checking…", variant: "secondary" as const }
    : health.isError
      ? { label: "Offline", variant: "destructive" as const }
      : { label: "Connected", variant: "default" as const };

  async function checkAgain() {
    const result = await health.refetch();
    if (result.isError) {
      toast.error("API is not reachable", { description: getApiErrorMessage(result.error) });
    } else {
      toast.success("API is up and running");
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          API status
          <Badge variant={status.variant}>{status.label}</Badge>
        </CardTitle>
        <CardDescription className="break-all">{env.NEXT_PUBLIC_API_URL}</CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            onClick={checkAgain}
            disabled={health.isFetching}
          >
            <RefreshCw className={health.isFetching ? "animate-spin" : undefined} aria-hidden />
            Check again
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
