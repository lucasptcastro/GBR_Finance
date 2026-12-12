import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  PageActions,
  PageContainer,
  PageContent,
  PageDescription,
  PageHeader,
  PageHeaderContent,
  PageTitle,
} from "@/app/_components/page-container";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getRole } from "@/data/get-role";
import { db } from "@/db";
import { auth } from "@/lib/auth";

import { AddSystemUpdateButton } from "./_components/add-system-update-button";
import { SystemUpdatesTimeline } from "./_components/system-updates-timeline";

export default async function UpdatesPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/");
  }

  const { role } = await getRole();

  const isAdmin = role?.slug === "admin";

  const systemUpdates = await db.query.systemUpdatesTable.findMany();

  return (
    <PageContainer>
      <PageHeader>
        <PageHeaderContent>
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink className="font-semibold">
                  Sistema
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-primary" />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-primary font-semibold">
                  Atualizações
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <PageTitle>Atualizações</PageTitle>
          <PageDescription>
            <span className="text-muted-foreground font-sans font-medium">
              Acompanhe as novidades e melhorias implementadas no sistema
            </span>
          </PageDescription>
        </PageHeaderContent>
        {isAdmin && (
          <PageActions>
            <AddSystemUpdateButton />
          </PageActions>
        )}
      </PageHeader>

      <PageContent>
        <SystemUpdatesTimeline
          systemUpdates={systemUpdates}
          isAdmin={isAdmin}
        />
      </PageContent>
    </PageContainer>
  );
}
