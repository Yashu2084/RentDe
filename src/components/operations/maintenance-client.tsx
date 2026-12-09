"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge, getStatusTone } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";
import { formatDateIN } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/money";

interface PropertyOpt {
  id: string;
  name: string;
  units: Array<{ id: string; unitNumber: string }>;
}

interface TicketRow {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  assignedTo: string | null;
  estimatedCost: string | null;
  reportedAt: string;
  propertyName: string;
  unitNumber: string | null;
}

export function MaintenanceClient({
  properties,
  tickets,
}: {
  properties: PropertyOpt[];
  tickets: TicketRow[];
}) {
  const router = useRouter();
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [unitId, setUnitId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [assignedTo, setAssignedTo] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProp = properties.find((p) => p.id === propertyId);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          unitId: unitId || null,
          title,
          description,
          priority,
          assignedTo: assignedTo || null,
          estimatedCost: estimatedCost ? Number(estimatedCost) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to log maintenance ticket");
        return;
      }
      setTitle("");
      setDescription("");
      setAssignedTo("");
      setEstimatedCost("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/maintenance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Log Maintenance Request</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="mb-3 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label>Property *</Label>
                <Select
                  required
                  value={propertyId}
                  onChange={(e) => {
                    setPropertyId(e.target.value);
                    setUnitId("");
                  }}
                >
                  <option value="">Select property...</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Unit (Optional)</Label>
                <Select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                >
                  <option value="">Common Area / Building</option>
                  {(selectedProp?.units ?? []).map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>
              </div>
              <div>
                <Label>Assigned Vendor / Technician</Label>
                <Input
                  placeholder="Ramesh Plumbing"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label>Issue Title *</Label>
                <Input
                  required
                  placeholder="Water seepage in master bathroom"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Estimated Cost (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="2500"
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Issue Description *</Label>
              <Textarea
                required
                placeholder="Detailed description of issue and access instructions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={loading || !propertyId}>
                <Plus className="h-4 w-4" />
                {loading ? "Saving..." : "Log Ticket"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {tickets.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#EAEAEA] bg-white p-8 text-center text-sm text-[#737373]">
          No maintenance requests logged yet.
        </div>
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Issue</TableTh>
                <TableTh>Property · Unit</TableTh>
                <TableTh>Priority</TableTh>
                <TableTh>Assigned</TableTh>
                <TableTh className="text-right">Est. Cost</TableTh>
                <TableTh>Reported</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Update</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {tickets.map((t) => (
                <TableRow key={t.id}>
                  <TableTd>
                    <p className="font-medium">{t.title}</p>
                    <p className="text-xs text-[#737373] line-clamp-1">
                      {t.description}
                    </p>
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {t.propertyName}
                    {t.unitNumber ? ` · ${t.unitNumber}` : ""}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(t.priority)}>{t.priority}</Badge>
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {t.assignedTo || "Unassigned"}
                  </TableTd>
                  <TableTd className="text-right tabular-nums">
                    {t.estimatedCost ? formatINR(t.estimatedCost) : "—"}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(t.reportedAt)}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(t.status)}>
                      {t.status.replaceAll("_", " ")}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <Select
                      value={t.status}
                      onChange={(e) => updateStatus(t.id, e.target.value)}
                      className="h-8 w-36 text-xs"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="WAITING">WAITING</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </Select>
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
