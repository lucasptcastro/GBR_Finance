import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppFooter } from "@/app/(protected)/_components/app-footer";
import { AppSidebar } from "@/app/(protected)/_components/app-sidebar";
import { SystemUpdateAnnouncement } from "@/app/_components/system-update-announcement";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getRole } from "@/data/get-role";
import { auth } from "@/lib/auth";

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default async function ProtectedLayout({
  children,
}: ProtectedLayoutProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/");
  }

  const { role } = await getRole();

  const roleSlug = role?.slug ? role.slug : "member";

  return (
    <SidebarProvider>
      <AppSidebar userRole={roleSlug} />
      {/* min-w-0: impede tabelas largas de esticarem a página; elas rolam no próprio container */}
      <main className="flex min-h-svh w-full min-w-0 flex-col">
        <SidebarTrigger />
        <div className="flex-1">{children}</div>
        <AppFooter />
      </main>
      <SystemUpdateAnnouncement userId={session.user.id} />
    </SidebarProvider>
  );
}
