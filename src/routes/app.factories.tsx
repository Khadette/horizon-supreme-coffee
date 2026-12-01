import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, SectionCard, StatusBadge } from "@/components/erp/bits";
import { useErp } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { kg } from "@/lib/format";

export const Route = createFileRoute("/app/factories")({
  ssr: false,
  head: () => pageHead("Factories"),
  component: Factories,
});

function Factories() {
  const { t } = useI18n();
  const { data } = useErp();
  return (
    <div>
      <PageHeader title={t("fac.title")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {data.factories.map((f) => {
          const intake = data.intakes.filter((i) => i.factoryId === f.id).reduce((s, i) => s + i.netWeight, 0);
          const flour = data.batches.filter((b) => b.factoryId === f.id).reduce((s, b) => s + (b.actualOutputKg ?? 0), 0);
          const farmers = data.farmers.filter((x) => x.factoryId === f.id).length;
          return (
            <SectionCard key={f.id} title={f.name} action={<StatusBadge status="ok" label={t("common.active")} />}>
              <p className="mb-3 text-sm text-muted-foreground">{f.location}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-muted-foreground">{t("fac.employees")}</dt><dd className="num font-semibold">{f.employees}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("kpi.farmers")}</dt><dd className="num font-semibold">{farmers}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("kpi.coffeeReceived")}</dt><dd className="num font-semibold">{kg(intake)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("fac.output")}</dt><dd className="num font-semibold">{kg(Math.round(flour))}</dd></div>
              </dl>
            </SectionCard>
          );
        })}
      </div>
    </div>
  );
}
