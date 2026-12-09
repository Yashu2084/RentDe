import React from "react";
import { FolderClosed, Download } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listDocumentsWithSignedUrls } from "@/services/document.service";
import { formatDateIN } from "@/lib/utils/date";
import { PageHeader, EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";
import { DocumentUploadForm } from "@/components/documents/documents-client";

export default async function DocumentsPage() {
  const ctx = await requirePageAuth();

  const [documents, properties, tenants] = await Promise.all([
    listDocumentsWithSignedUrls(ctx.organization.id),
    prisma.property.findMany({
      where: { organizationId: ctx.organization.id, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.tenant.findMany({
      where: { organizationId: ctx.organization.id },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents & Agreements"
        description="Private, signed-download repository for rental agreements, tenant IDs, and maintenance invoices."
      />

      <DocumentUploadForm properties={properties} tenants={tenants} />

      {documents.length === 0 ? (
        <EmptyState
          icon={FolderClosed}
          title="No documents uploaded yet"
          description="Upload rental agreements, tenant KYC documents, or property records above."
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Document</TableTh>
                <TableTh>Category</TableTh>
                <TableTh>Linked Property / Tenant</TableTh>
                <TableTh>Uploaded</TableTh>
                <TableTh>Expiry</TableTh>
                <TableTh className="text-right">Download</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableTd className="font-medium">{doc.name}</TableTd>
                  <TableTd>
                    <Badge tone="neutral">
                      {doc.category.replaceAll("_", " ")}
                    </Badge>
                  </TableTd>
                  <TableTd className="text-xs text-[#737373]">
                    {[doc.property?.name, doc.tenant?.fullName]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(doc.createdAt)}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(doc.expiryDate)}
                  </TableTd>
                  <TableTd className="text-right">
                    <a
                      href={doc.downloadUrl}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#176B52] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </TableTd>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      )}
    </div>
  );
}
