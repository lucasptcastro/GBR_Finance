import { HTMLAttributes, ReactNode } from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface UserSummaryCardProps {
  icon: ReactNode;
  title: string;
  amount: number | string;
  className?: HTMLAttributes<HTMLDivElement>["className"];
}

export function SummaryCard({
  icon,
  title,
  amount,
  className,
}: UserSummaryCardProps) {
  return (
    // justify-between: valor sempre no rodapé, alinhado entre cards da mesma linha
    <Card className={cn("min-w-0 justify-between bg-transparent", className)}>
      <CardHeader className="flex flex-row items-center gap-3">
        <div className="shrink-0">{icon}</div>
        <p
          className="text-muted-foreground line-clamp-2 min-w-0 text-sm leading-tight"
          title={title}
        >
          {title}
        </p>
      </CardHeader>
      <CardContent className="min-w-0">
        <p
          className="truncate text-2xl font-bold tabular-nums"
          title={String(amount)}
        >
          {amount}
        </p>
      </CardContent>
    </Card>
  );
}
