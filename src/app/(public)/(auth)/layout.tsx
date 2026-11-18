import { RedirectIfSignedIn } from "@/features/auth/components/RedirectIfSignedIn";

/**
 * Sign-up, sign-in and password pages: a centred card. The navbar and footer
 * come from the parent (public) layout, so they match every other public page.
 *
 * Signed-in users are sent away from these pages: by src/proxy.ts on the server
 * and RedirectIfSignedIn in the browser.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-start justify-center bg-muted px-4 pt-10 pb-16 sm:items-center sm:py-16">
      <div className="w-full max-w-md rounded-xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        <RedirectIfSignedIn>{children}</RedirectIfSignedIn>
      </div>
    </div>
  );
}
