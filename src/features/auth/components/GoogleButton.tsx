import { getAuthGoogleLoginUrl } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import { env } from "@/env";
import { DEFAULT_AFTER_AUTH_PATH } from "@/lib/auth/redirect";

type GoogleButtonProps = {
  /** Frontend path to return to after signing in. */
  next?: string;
  label?: string;
};

/**
 * Starts Google sign-in (also used to sign up). It's a normal link, not a
 * fetch: the browser goes to the API, then to Google, then back to the app.
 */
export function GoogleButton({ next = DEFAULT_AFTER_AUTH_PATH, label = "Continue with Google" }: GoogleButtonProps) {
  const href = `${env.NEXT_PUBLIC_API_URL}${getAuthGoogleLoginUrl({ next })}`;

  return (
    <Button variant="outline" size="lg" className="w-full" asChild>
      <a href={href}>
        <GoogleLogo />
        {label}
      </a>
    </Button>
  );
}

/**
 * Google's "G" mark in a single colour (currentColor), so it follows our theme
 * tokens like every other colour in the app.
 */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.71 14.54 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51Z"
      />
    </svg>
  );
}
