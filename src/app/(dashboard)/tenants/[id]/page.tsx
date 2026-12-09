import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getTenantProfile } from "@/services/tenant.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN, formatDateTimeIN } from "@/lib/utils/date";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";

export default async function TenantProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  let profile;
  try {
    profile = await getTenantProfile(ctx.organization.id, id);
  } catch {
    notFound();
  }

  const { tenant, outstandingBalance, activityLogs } = profile;
  const currentTenancy =
    tenant.tenancies.find((t) =>
      ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"].includes(t.status)
    ) ?? tenant.tenancies[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tenants
        </Link>
      </div>

      <PageHeader
        title={tenant.fullName}
        description={`${tenant.mobileNumber}${tenant.email ? ` · ${tenant.email}` : ""}`}
        actions={
          <>
            {currentTenancy ? (
              <Link
                href={`/tenancies/${currentTenancy.id}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#EAEAEA] bg-white px-3.5 py-2 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
              >
                Manage Tenancy
              </Link>
            ) : null}
            <Link
              href={`/payments/new?tenantId=${tenant.id}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Link>
          </>
        }
      />

      {/* Top Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Tenant Status</p>
            <div className="mt-2">
              <Badge tone={getStatusTone(tenant.status)}>
                {tenant.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-[#737373]">
              {currentTenancy
                ? `${currentTenancy.property.name} · Unit ${currentTenancy.unit.unitNumber}`
                : "No unit assigned"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Monthly Rent</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {currentTenancy ? formatINR(currentTenancy.monthlyRent) : "—"}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Due day: {currentTenancy ? `${currentTenancy.rentDueDay}th` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Security Deposit Held
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {currentTenancy?.securityDeposit
                ? formatINR(currentTenancy.securityDeposit.heldAmount)
                : "₹0"}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              {currentTenancy?.securityDeposit?.status ?? "N/A"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Outstanding Balance
            </p>
            <p
              className={`mt-1 text-2xl font-semibold tabular-nums ${
                outstandingBalance > 0 ? "text-[#B83A3A]" : "text-[#176B52]"
              }`}
            >
              {formatINR(outstandingBalance)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              {tenant.rentInvoices.length} total invoices
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Personal & Agreement Details */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal & ID Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#737373]">ID Type / Reference</span>
              <span className="font-medium">
                {tenant.idType || "—"} {tenant.idReference ? `(${tenant.idReference})` : ""}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">Emergency Contact</span>
              <span className="font-medium">
                {tenant.emergencyName || "—"} {tenant.emergencyPhone ? `· ${tenant.emergencyPhone}` : ""}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#737373]">Permanent Address</span>
              <span className="text-right">{tenant.permanentAddress || "—"}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tenancy & Agreement History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {tenant.tenancies.length === 0 ? (
              <p className="text-[#737373]">No tenancy history recorded.</p>
            ) : (
              tenant.tenancies.map((ten) => (
                <div
                  key={ten.id}
                  className="flex items-center justify-between rounded-md border border-[#EAEAEA] p-3"
                >
                  <div>
                    <Link
                      href={`/tenancies/${ten.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {ten.property.name} · Unit {ten.unit.unitNumber}
                    </Link>
                    <p className="text-xs text-[#737373]">
                      Move-in: {formatDateIN(ten.moveInDate)}
                      {ten.actualMoveOutDate
                        ? ` · Moved out: ${formatDateIN(ten.actualMoveOutDate)}`
                        : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge tone={getStatusTone(ten.status)}>{ten.status}</Badge>
                    <p className="mt-1 text-xs font-medium tabular-nums">
                      {formatINR(ten.monthlyRent)}/mo
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {tenant.payments.length === 0 ? (
            <p className="p-5 text-sm text-[#737373]">No payments recorded yet.</p>
          ) : (
            <TableWrapper className="border-0 rounded-none">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Receipt #</TableTh>
                    <TableTh>Date</TableTh>
                    <TableTh>Method</TableTh>
                    <TableTh>Reference</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh className="text-right">Amount</TableTh>
                  </TableRow>
                </TableHead>
                <tbody>
                  {tenant.payments.map((pay) => (
                    <TableRow key={pay.id}>
                      <TableTd>
                        <Link
                          href={`/payments/${pay.id}`}
                          className="font-medium text-[#176B52] hover:underline"
                        >
                          {pay.receiptNumber}
                        </Link>
                      </TableTd>
                      <TableTd className="text-[#737373]">
                        {formatDateIN(pay.paymentDate)}
                      </TableTd>
                      <TableTd>{pay.paymentMethod}</TableTd>
                      <TableTd className="text-[#737373]">
                        {pay.transactionReference || "—"}
                      </TableTd>
                      <TableTd>
                        <Badge tone={getStatusTone(pay.status)}>
                          {pay.status}
                        </Badge>
                      </TableTd>
                      <TableTd className="text-right font-medium tabular-nums">
                        {formatINR(pay.amountReceived)}
                      </TableTd>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </CardContent>
      </Card>

      {/* Activity Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activityLogs.length === 0 ? (
            <p className="text-sm text-[#737373]">No activity recorded yet.</p>
          ) : (
            activityLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-4 border-b border-[#EAEAEA] pb-2.5 last:border-b-0 last:pb-0 text-xs"
              >
                <span className="text-[#171717]">{log.summary}</span>
                <span className="shrink-0 text-[#737373]">
                  {formatDateTimeIN(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
