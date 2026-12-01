import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, SectionCard } from "@/components/erp/bits";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useScoped } from "@/lib/erp-store";
import { useI18n, type TKey } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/app/audit")({
  ssr: false,
  head: () => pageHead("Audit Logs"),
  component: Audit,
});

function Audit() {
  const { t } = useI18n();
  const { auditLogs } = useScoped();
  return (
    <div>
      <PageHeader title={t("audit.title")} subtitle={`${auditLogs.length}`} />
      <SectionCard title={t("audit.title")}>
        <div className="-m-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common.date")}</TableHead>
                <TableHead>{t("audit.user")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("auth.role")}</TableHead>
                <TableHead>{t("audit.action")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("audit.module")}</TableHead>
                <TableHead>{t("audit.record")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.slice(0, 100).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="num text-xs">{fmtDateTime(l.date)}</TableCell>
                  <TableCell className="text-sm">{l.user}</TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">{t(`role.${l.role}` as TKey)}</TableCell>
                  <TableCell className="text-sm">{l.action}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{l.module}</TableCell>
                  <TableCell className="num text-xs">{l.record}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </SectionCard>
    </div>
  );
}
