"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ImageUp, LoaderCircle, Trash2 } from "lucide-react";
import { useId, useRef } from "react";
import { toast } from "sonner";

import { getAuthMeQueryKey } from "@/api/generated/endpoints/auth/auth";
import { useUsersRemoveMyImage, useUsersUploadMyImage } from "@/api/generated/endpoints/users/users";
import type { CurrentUser } from "@/api/generated/models";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { imageProblem, PHOTO_TYPES } from "../photo";

/** Your profile photo: upload (checked here first, squared by the server) or remove it. */
export function ProfilePhoto({ user }: { user: CurrentUser }) {
  const queryClient = useQueryClient();
  const upload = useUsersUploadMyImage();
  const remove = useUsersRemoveMyImage();
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const busy = upload.isPending || remove.isPending;

  const saved = (updated: CurrentUser, message: string) => {
    queryClient.setQueryData(getAuthMeQueryKey(), updated);
    toast.success(message);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const problem = imageProblem(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      saved(await upload.mutateAsync({ data: { file } }), "Photo updated");
    } catch (error) {
      toast.error("Couldn't upload the photo", { description: getApiErrorMessage(error) });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <UserAvatar user={user} size="lg" />
      <div className="grid gap-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              event.target.value = ""; // the same file can be picked again
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            aria-describedby={hintId}
            onClick={() => input.current?.click()}
          >
            {upload.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <ImageUp aria-hidden />}
            {user.imageUrl ? "Change photo" : "Upload photo"}
          </Button>
          {user.imageUrl && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={async () => {
                try {
                  saved(await remove.mutateAsync(), "Photo removed");
                } catch (error) {
                  toast.error("Couldn't remove the photo", { description: getApiErrorMessage(error) });
                }
              }}
            >
              <Trash2 aria-hidden />
              Remove photo
            </Button>
          )}
        </div>
        <p id={hintId} className="text-sm text-muted-foreground">
          Optional. JPEG, PNG or WebP, up to 5 MB; it&apos;s cropped to a square.
        </p>
      </div>
    </div>
  );
}
