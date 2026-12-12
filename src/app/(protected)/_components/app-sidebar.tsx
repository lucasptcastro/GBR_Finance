"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/app/_components/theme-toggle";
import { clearAllCookies } from "@/helpers/clear-all-cookies";
import { formatEmail } from "@/helpers/email-format";
import { getFirstAndLastName, getUserInitials } from "@/helpers/name-format";
import { authClient } from "@/lib/auth-client";
import {
  BankIcon,
  ChartDonutIcon,
  EggIcon,
  HandArrowDownIcon,
  HandArrowUpIcon,
  MegaphoneIcon,
  ReceiptIcon,
  SignOutIcon,
  SpinnerIcon,
  TruckIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { PackageIcon, WarehouseIcon } from "lucide-react";

interface AppSidebarProps {
  userRole: string;
}

const items: {
  group: string;
  hideLabel?: boolean;
  items: { title: string; url: string; icon: React.ElementType }[];
  permissions: string[];
}[] = [
  {
    group: "Menu Principal",
    hideLabel: true,
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: ChartDonutIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  {
    group: "Produção",
    items: [
      {
        title: "Acompanhamento",
        url: "/production",
        icon: EggIcon,
      },
      {
        title: "Galpões",
        url: "/warehouses",
        icon: WarehouseIcon,
      },
      {
        title: "Estoque",
        url: "/stock",
        icon: PackageIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  {
    group: "Financeiro",
    items: [
      {
        title: "Contas bancárias",
        url: "/bank-accounts",
        icon: BankIcon,
      },
      {
        title: "Contas a receber",
        url: "/",
        icon: HandArrowDownIcon,
      },
      {
        title: "Contas a pagar",
        url: "/",
        icon: HandArrowUpIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  {
    group: "Pessoas",
    items: [
      {
        title: "Clientes",
        url: "/customers",
        icon: UsersIcon,
      },
      {
        title: "Fornecedores",
        url: "/suppliers",
        icon: TruckIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  {
    group: "Vendas",
    items: [
      {
        title: "Vendas",
        url: "/sales",
        icon: ReceiptIcon,
      },
      {
        title: "Crediário",
        url: "/customers-credit",
        icon: HandArrowDownIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  {
    group: "Sistema",
    items: [
      {
        title: "Atualizações",
        url: "/updates",
        icon: MegaphoneIcon,
      },
    ],
    permissions: ["admin", "member"],
  },
  // {
  //   group: "Sistema",
  //   items: [
  //     {
  //       title: "Usuários",
  //       url: "/users",
  //       icon: UsersIcon,
  //     },
  //   ],
  //   permissions: ["admin"],
  // },
];

export function AppSidebar({ userRole }: AppSidebarProps) {
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const session = authClient.useSession();

  const pathname = usePathname();

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      clearAllCookies();
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/");
          },
        },
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4">
        <div className="flex items-center">
          <Image
            alt="Logotipo Granja Barreto"
            src="/sidebar-light-logotipo.svg"
            width={136}
            height={28}
            className="dark:hidden"
            priority
          />
          <Image
            alt="Logotipo Granja Barreto"
            src="/sidebar-dark-logotipo.svg"
            width={136}
            height={28}
            className="hidden dark:block"
            priority
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        {items.map((item) => {
          const hasPermission = item.permissions.includes(userRole);

          if (!hasPermission) return null;

          return (
            <SidebarGroup key={item.group}>
              {item.hideLabel ? null : (
                <SidebarGroupLabel>{item.group}</SidebarGroupLabel>
              )}
              <SidebarGroupContent className="space-y-1">
                {item.items.map((menu) => (
                  <SidebarMenu key={menu.title}>
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname === menu.url}
                      >
                        <Link href={menu.url}>
                          <menu.icon
                            className={`${pathname === menu.url && "text-primary"}`}
                          />
                          <span
                            className={`${pathname === menu.url && "text-primary"} text-sm font-semibold`}
                          >
                            {menu.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="border-t">
        <div className="flex w-full flex-col gap-3 p-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary">
                {getUserInitials(session.data?.user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm">
                {getFirstAndLastName(session.data?.user.name)}
              </p>
              <p className="text-muted-foreground truncate text-xs">
                {formatEmail(session.data?.user.email)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <ThemeToggle />

            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={isLoading}
            >
              {isLoading ? (
                <SpinnerIcon className="size-4 animate-spin" />
              ) : (
                <SignOutIcon className="size-4" />
              )}
              Sair
            </Button>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
