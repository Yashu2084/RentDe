"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";

export function DocumentUploadForm({
  properties,
  tenants,
}: {
  properties: Array<{ id: string; name: string }>;
  tenants: Array<{ id: string; fullName: string }>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("RENTAL_AGREEMENT");
  const [propertyId, setPropertyId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please choose a file to upload.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("name", name || file.name);
      fd.append("category", category);
      if (propertyId) fd.append("propertyId", propertyId);
      if (tenantId) fd.append("tenantId", tenantId);
      if (expiryDate) fd.append("expiryDate", expiryDate);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      setName("");
      setFile(null);
      setExpiryDate("");
      router.refresh();
    } catch {
      setError("Network error while uploading document.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Document or Agreement</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="mb-4 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label>Document Name</Label>
            <Input
              placeholder="Lease Agreement — Unit F01"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <Label>Category</Label>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="RENTAL_AGREEMENT">Rental Agreement</option>
              <option value="TENANT_ID">Tenant ID</option>
              <option value="PROPERTY_DOCUMENT">Property Document</option>
              <option value="PAYMENT_RECEIPT">Payment Receipt</option>
              <option value="MAINTENANCE_INVOICE">Maintenance Invoice</option>
              <option value="OTHER">Other</option>
            </Select>
          </div>
          <div>
            <Label>Expiry Date (Optional)</Label>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div>
            <Label>Property (Optional)</Label>
            <Select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
            >
              <option value="">None</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Tenant (Optional)</Label>
            <Select
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
            >
              <option value="">None</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>File (PDF, PNG, JPG, DOCX · max 10 MB) *</Label>
            <Input
              type="file"
              required
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" disabled={loading}>
              <Upload className="h-4 w-4" />
              {loading ? "Uploading..." : "Upload Securely"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
