import { BookOpen, Database, ExternalLink, FileJson, HeartPulse, Mail, Wrench } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { env } from "@/env";

const api = env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");

// The local tools from specsentinel-server's docker-compose.yml (ports as mapped there)
const LINKS = [
  { label: "API docs", hint: "Swagger: try every endpoint", href: `${api}/docs`, icon: BookOpen },
  { label: "OpenAPI", hint: "openapi.json, what pnpm gen:api reads", href: `${api}/openapi.json`, icon: FileJson },
  { label: "API health", hint: "Database and Redis checks", href: `${api}/health`, icon: HeartPulse },
  { label: "Mailpit", hint: "Every email the API sends", href: "http://localhost:8026", icon: Mail },
  {
    label: "Adminer",
    hint: "The database (password: specsentinel)",
    href: "http://localhost:8081/?pgsql=postgres&username=specsentinel&db=specsentinel",
    icon: Database,
  },
] as const;

/** Links to the local development tools. Only rendered in development. */
export function DevLinksCard() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="size-4 text-muted-foreground" aria-hidden />
          Development links
        </CardTitle>
        <CardDescription>Only shown while running in development.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1">
          {LINKS.map(({ label, hint, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="grid min-w-0 flex-1">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="truncate text-xs text-muted-foreground">{hint}</span>
                </span>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-label="opens in a new tab" />
              </a>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
