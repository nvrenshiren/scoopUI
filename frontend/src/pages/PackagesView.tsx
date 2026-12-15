import { Package, Search } from "lucide-react";

import { t } from "@/lib/i18n";
import { useApp, useLang } from "@/stores/store";
import type { PackageTab } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InstalledView } from "@/pages/InstalledView";
import { BrowseView } from "@/pages/BrowseView";

export function PackagesView() {
  useLang();
  const tab = useApp((s) => s.packageTab);
  const installedCount = useApp((s) => s.installed.length);
  const availableCount = useApp((s) => s.available.length);

  function selectTab(next: string) {
    useApp.setState({ packageTab: next as PackageTab });
  }

  return (
    <Tabs value={tab} onValueChange={selectTab} className="flex h-full min-w-0 flex-col">
      <PageHeader icon={Package} title={t("packages.title")} description={t("packages.desc")} />
      <div className="shrink-0 px-8 pt-5">
        <TabsList aria-label={t("packages.title")}>
          <TabsTrigger value="catalog">
            <Search className="size-3.5" aria-hidden="true" />
            {t("packages.tab.catalog")}
            {availableCount > 0 && (
              <span className="text-xs tabular-nums">
                {availableCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="installed">
            <Package className="size-3.5" aria-hidden="true" />
            {t("packages.tab.installed")}
            <span className="text-xs tabular-nums">
              {installedCount}
            </span>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="catalog" className="min-h-0 flex-1">
        <BrowseView embedded />
      </TabsContent>
      <TabsContent value="installed" className="min-h-0 flex-1">
        <InstalledView embedded />
      </TabsContent>
    </Tabs>
  );
}
