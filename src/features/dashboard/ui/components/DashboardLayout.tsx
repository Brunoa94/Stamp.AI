/**
 * DashboardLayout
 *
 * Page shell for the luxury dashboard:
 * - Off-white surface, heading font family, chocolate text
 * - Header on top, dashboard grid below
 */

import { PropsWithChildren, ReactNode } from "react";
import { PageContainer } from "@/shared/ui/PageContainer";

interface DashboardLayoutPropsI extends PropsWithChildren {
  header: ReactNode;
}

export function DashboardLayout({ header, children }: DashboardLayoutPropsI) {
  return (
    <div className="min-h-screen bg-(--color-stamp-off-white) text-(--color-stamp-chocolate) pt-header">
      <div className="px-4 pb-16 pt-12 sm:px-6 lg:px-12">
        <PageContainer className="mx-auto max-w-screen-2xl">
          {header}
          <div className="mt-10">{children}</div>
        </PageContainer>
      </div>
    </div>
  );
}
