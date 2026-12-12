"use client";

import { Clock, Package } from "lucide-react";

import { SystemUpdateIcon } from "@/app/_components/system-update-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { systemUpdatesTable } from "@/db/schema";
import { compareSemverDesc } from "@/lib/compare-semver";

import { TimelineActions } from "./timeline-actions";

interface SystemUpdatesTimelineProps {
  systemUpdates: (typeof systemUpdatesTable.$inferSelect)[];
  isAdmin: boolean;
}

export function SystemUpdatesTimeline({
  systemUpdates,
  isAdmin,
}: SystemUpdatesTimelineProps) {
  const sortedUpdates = [...systemUpdates].sort((a, b) => {
    const versionDiff = compareSemverDesc(a.version, b.version);
    if (versionDiff !== 0) return versionDiff;

    return (
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });

  if (sortedUpdates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Package className="text-muted-foreground mx-auto h-12 w-12" />
        <h3 className="mt-4 text-lg font-semibold">
          Nenhuma atualização encontrada
        </h3>
        <p className="text-muted-foreground">
          Ainda não há atualizações registradas no sistema.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="relative">
        {/* Linha vertical da timeline */}
        <div className="bg-border absolute top-0 left-4 h-full w-px"></div>

        {sortedUpdates.map((update) => (
          <div
            key={update.id}
            className="relative flex items-start space-x-6 pb-8"
          >
            {/* Ícone da timeline */}
            <div className="bg-primary relative z-10 flex h-8 w-8 items-center justify-center rounded-full">
              <Package className="text-primary-foreground h-4 w-4" />
            </div>

            {/* Conteúdo da atualização */}
            <div className="min-w-0 flex-1">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <CardTitle className="text-lg">
                        Versão {update.version}
                      </CardTitle>
                      <Badge variant="secondary">
                        <Clock className="mr-1 h-3 w-3" />
                        {new Date(update.createdAt).toLocaleDateString(
                          "pt-BR",
                          {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          },
                        )}
                      </Badge>
                    </div>
                    {isAdmin && <TimelineActions systemUpdate={update} />}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <h4 className="text-muted-foreground font-medium">
                      Novidades desta versão:
                    </h4>
                    <ul className="space-y-2">
                      {update.description.map((item, itemIndex) => (
                        <li
                          key={itemIndex}
                          className="flex items-start space-x-3"
                        >
                          <SystemUpdateIcon
                            name={item.icon}
                            className="text-primary mt-0.5 h-4 w-4 flex-shrink-0"
                          />
                          <span className="text-sm leading-relaxed">
                            {item.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
