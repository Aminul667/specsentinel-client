import { redirect } from "next/navigation";

/** /admin has no page of its own: it opens the users. */
export default function AdminPage() {
  redirect("/admin/users");
}
