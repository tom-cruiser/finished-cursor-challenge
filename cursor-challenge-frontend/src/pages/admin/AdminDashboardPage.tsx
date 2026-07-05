import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  GitMerge,
  Search,
  Users,
} from "lucide-react";
import { DataTable, MetricCard } from "@/components/admin";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui";
import { useAdminContext } from "@/contexts";
import {
  filterAccountRecords,
  filterAlertLogs,
  formatAlertTimestamp,
  getDuplicateGroups,
  mergeDuplicateGroup,
} from "@/lib/admin-utils";
import * as hospitalApi from "@/lib/api/hospital";
import { mapParentToAccountRecord } from "@/lib/api/mappers";
import type { AccountRecord, AlertLog } from "@/types/admin";

export function AdminDashboardPage() {
  const { metrics, overdueAlerts, isLoading, error } = useAdminContext();
  const [alertFilter, setAlertFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [mergeMessage, setMergeMessage] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    setAccountsError(null);

    try {
      const parents = await hospitalApi.listParents();
      setAccounts(parents.map(mapParentToAccountRecord));
    } catch (err) {
      setAccountsError(err instanceof Error ? err.message : "Failed to load registered parents.");
      setAccounts([]);
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const filteredAlerts = useMemo(
    () => filterAlertLogs(overdueAlerts, alertFilter),
    [overdueAlerts, alertFilter],
  );

  const filteredAccounts = useMemo(
    () => filterAccountRecords(accounts, accountFilter),
    [accounts, accountFilter],
  );

  const duplicateGroups = useMemo(
    () => getDuplicateGroups(filteredAccounts),
    [filteredAccounts],
  );

  const completionRateLabel = useMemo(
    () => (metrics.completionRate * 100).toFixed(1),
    [metrics.completionRate],
  );

  function handleMerge(groupId: string, keepAccountId: string) {
    setAccounts((current) => mergeDuplicateGroup(current, groupId, keepAccountId));
    setMergeMessage("Duplicate records merged locally. Backend merge is not yet supported.");
  }

  const alertColumns = [
    {
      key: "timestamp",
      header: "Time",
      className: "whitespace-nowrap w-36",
      render: (log: AlertLog) => (
        <span className="text-health-text-muted">{formatAlertTimestamp(log.timestamp)}</span>
      ),
    },
    {
      key: "message",
      header: "Alert",
      render: (log: AlertLog) => (
        <div>
          <p className="font-medium text-health-text">{log.message}</p>
          <p className="mt-0.5 text-xs text-health-text-muted">{log.doseLabel}</p>
        </div>
      ),
    },
    {
      key: "region",
      header: "Region",
      className: "whitespace-nowrap",
      render: (log: AlertLog) => log.region,
    },
    {
      key: "phone",
      header: "Phone",
      className: "whitespace-nowrap font-mono text-xs",
      render: (log: AlertLog) => log.phoneNumber,
    },
    {
      key: "severity",
      header: "Severity",
      className: "whitespace-nowrap",
      render: (log: AlertLog) => (
        <Badge priority={log.severity === "high" ? "high" : "medium"}>
          {log.severity === "high" ? "High" : "Medium"}
        </Badge>
      ),
    },
  ];

  const accountColumns = [
    {
      key: "parent",
      header: "Account",
      render: (record: AccountRecord) => (
        <div>
          <p className="font-medium text-health-text">{record.parentName}</p>
          <p className="text-xs text-health-text-muted">{record.region}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      className: "whitespace-nowrap font-mono text-xs",
      render: (record: AccountRecord) => record.phoneNumber,
    },
    {
      key: "children",
      header: "Children",
      className: "whitespace-nowrap text-center",
      render: (record: AccountRecord) => record.childCount,
    },
    {
      key: "status",
      header: "Status",
      className: "whitespace-nowrap",
      render: (record: AccountRecord) =>
        record.duplicateGroupId ? (
          <Badge priority="high">Duplicate</Badge>
        ) : (
          <Badge priority="core">Verified</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-navy">
          Platform Executive Dashboard
        </h2>
        <p className="mt-1 text-sm text-health-text-muted">
          Hospital metrics, overdue alerts, and registered parent lookup.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard
          label="Registered Parents"
          value={metrics.totalRegisteredParents.toLocaleString()}
          icon={Users}
          subtitle="At your hospital"
        />

        <MetricCard
          label="Overdue Vaccinations"
          value={`${metrics.overdueAlerts}`}
          icon={AlertTriangle}
          subtitle={`${Math.round(metrics.completionRate * 100)}% completion rate`}
          priority="high"
        />

        <MetricCard
          label="Active Vaccines"
          value={metrics.vaccinesTracked.toString()}
          icon={CalendarCheck}
          subtitle={`${metrics.totalChildren} children registered`}
          priority="core"
          trend={`${metrics.dueSoon} due soon`}
        />
      </div>

      {error && (
        <p className="text-sm text-danger-bright" role="alert">
          {error}
        </p>
      )}

      {isLoading && (
        <p className="text-sm text-health-text-muted">Loading hospital dashboard...</p>
      )}

      <section className="space-y-4" aria-labelledby="alert-logs-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 id="alert-logs-heading" className="text-lg font-semibold text-navy">
              Recent Alert Logs
            </h3>
            <p className="mt-1 text-sm text-health-text-muted">
              Overdue vaccination alerts for registered children.
            </p>
          </div>
          <div className="w-full sm:max-w-xs">
            <Input
              label="Filter alerts"
              placeholder="Phone, child, region..."
              value={alertFilter}
              onChange={(event) => setAlertFilter(event.target.value)}
              aria-label="Filter alert logs by phone number, child name, or region"
            />
          </div>
        </div>

        <DataTable
          columns={alertColumns}
          data={filteredAlerts}
          getRowId={(log) => log.id}
          caption="Recent vaccination alert logs"
          emptyMessage="No overdue alerts. All schedules are on track."
        />
      </section>

      <section className="space-y-4" aria-labelledby="account-lookup-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 id="account-lookup-heading" className="text-lg font-semibold text-navy">
              Registered Parents
            </h3>
            <p className="mt-1 text-sm text-health-text-muted">
              Parents registered at your hospital with children assigned here.
            </p>
          </div>
          <div className="w-full sm:max-w-xs">
            <Input
              label="Search accounts"
              placeholder="Phone number or parent name..."
              value={accountFilter}
              onChange={(event) => {
                setAccountFilter(event.target.value);
                setMergeMessage(null);
              }}
              aria-label="Search accounts by phone number or parent name"
            />
          </div>
        </div>

        {accountsError && (
          <p className="text-sm text-danger-bright" role="alert">
            {accountsError}
          </p>
        )}

        {mergeMessage && (
          <div
            className="rounded-lg border border-teal/30 bg-teal-glow px-4 py-3 text-sm text-teal-muted"
            role="status"
          >
            {mergeMessage}
          </div>
        )}

        {duplicateGroups.length > 0 && (
          <div className="space-y-3">
            {duplicateGroups.map((group) => (
              <Card key={group.duplicateGroupId} className="border-alert/20 bg-alert-glow/10">
                <CardHeader className="border-b-0 pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-sm">Duplicate records detected</CardTitle>
                      <CardDescription>
                        {group.records.length} accounts share {group.phoneNumber}
                      </CardDescription>
                    </div>
                    <Badge priority="high">Merge required</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-3">
                  <div className="flex flex-wrap gap-2">
                    {group.records.map((record: AccountRecord) => (
                      <Button
                        key={record.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleMerge(group.duplicateGroupId, record.id)}
                      >
                        <GitMerge className="h-4 w-4" aria-hidden="true" />
                        Keep {record.parentName}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {accountsLoading ? (
          <p className="text-sm text-health-text-muted">Loading registered parents...</p>
        ) : (
          <DataTable
            columns={accountColumns}
            data={filteredAccounts}
            getRowId={(record) => record.id}
            caption="Registered parent accounts"
            emptyMessage="No parents registered at your hospital yet."
          />
        )}

        {accountFilter && filteredAccounts.length > 0 && duplicateGroups.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-health-text-muted">
            <Search className="h-4 w-4" aria-hidden="true" />
            No duplicate groups found for this search. All matching accounts are unique.
          </p>
        )}
      </section>

      <div className="flex items-center gap-2 rounded-lg border border-health-muted bg-health-muted/50 px-4 py-3 text-xs text-health-text-muted">
        <Activity className="h-4 w-4 text-teal" aria-hidden="true" />
        Live data from hospital API · {completionRateLabel}% completion rate
      </div>
    </div>
  );
}
