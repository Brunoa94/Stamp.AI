/**
 * ProfileLayout
 *
 * Page shell for the profile page, matching the orders layout:
 * - Header band: the shared diagonal photo backdrop behind the title
 * - Off-white surface with chocolate text for the sections below
 * - Uses PageContainer for consistent width with other pages
 */

import { PropsWithChildren, ReactNode } from "react";
import { PageContainer } from "@/shared/ui/PageContainer";
import { PageHeaderBand } from "@/shared/ui/PageHeaderBand";
import { staticAssetUrl } from "@/shared/helpers/staticAssetUrl";

interface ProfileLayoutProps extends PropsWithChildren {
  header: ReactNode;
}

export function ProfileLayout({ header, children }: ProfileLayoutProps) {
  return (
    <div className="min-h-screen bg-(--color-stamp-off-white) text-(--color-stamp-chocolate) pt-header">
      <PageHeaderBand src={staticAssetUrl("/backdrops/profile-sofia-tote.jpg")} imageClassName="object-[center_88%]">
        {header}
      </PageHeaderBand>
      <div className="px-4 py-16 sm:px-6 lg:px-12">
        <PageContainer className="mx-auto max-w-screen-2xl">
          <div className="space-y-6">{children}</div>
        </PageContainer>
      </div>
    </div>
  );
}
