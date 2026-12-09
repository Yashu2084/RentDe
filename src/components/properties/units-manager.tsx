"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge, getStatusTone } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";
import { formatINR } from "@/lib/utils/money";

interface UnitItem {
  id: string;
  unitNumber: string;
  floor: string;
  unitType: string;
  defaultRent: string;
  defaultDeposit: string;
  status: string;
  allowSharedOccupancy: boolean;
  tenantName?: string | null;
}

export function UnitsManager({
  propertyId,
  initialUnits,
}: {
  propertyId: string;
  initialUnits: UnitItem[];
}) {
  const router = useRouter();
  const [units, setUnits] = useState<UnitItem[]>(initialUnits);
  const [form, setForm] = useState({
    unitNumber: "",
    floor: "Ground",
    unitType: "2 BHK",
    defaultRent: "",
    defaultDeposit: "",
    allowSharedOccupancy: false,
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function handleAddUnit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          defaultRent: Number(form.defaultRent),
          defaultDeposit: Number(form.defaultDeposit || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add unit");
        return;
      }
      setUnits((prev) => [
        ...prev,
        {
          id: data.unit.id,
          unitNumber: data.unit.unitNumber,
          floor: data.unit.floor,
          unitType: data.unit.unitType,
          defaultRent: String(data.unit.defaultRent),
          defaultDeposit: String(data.unit.defaultDeposit),
          status: data.unit.status,
          allowSharedOccupancy: data.unit.allowSharedOccupancy,
        },
      ]);
      setForm({
        unitNumber: "",
        floor: form.floor,
        unitType: form.unitType,
        defaultRent: "",
        defaultDeposit: "",
        allowSharedOccupancy: false,
        description: "",
      });
      router.refresh();
    } catch {
      setError("Network error while adding unit.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(unitId: string, newStatus: string) {
    setError(null);
    const res = await fetch(`/api/units/${unitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update status");
      return;
    }
    setUnits((prev) =>
      prev.map((u) => (u.id === unitId ? { ...u, status: data.unit.status } : u))
    );
    router.refresh();
  }

  const filteredUnits = units.filter((u) =>
    statusFilter === "ALL" ? true : u.status === statusFilter
  );

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-4 py-3 text-xs text-[#B83A3A]">
          {error}
        </div>
      ) : null}

      {/* Add Unit Card */}
      <Card>
        <CardHeader>
          <CardTitle>Add Rental Unit</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddUnit} className="grid gap-4 sm:grid-cols-6">
            <div className="sm:col-span-1">
              <Label htmlFor="unitNumber">Unit No *</Label>
              <Input
                id="unitNumber"
                required
                placeholder="F01"
                value={form.unitNumber}
                onChange={(e) =>
                  setForm({ ...form, unitNumber: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-1">
              <Label htmlFor="floor">Floor</Label>
              <Input
                id="floor"
                placeholder="1st Floor"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
              />
            </div>
            <div className="sm:col-span-1">
              <Label htmlFor="unitType">Unit Type</Label>
              <Input
                id="unitType"
                placeholder="2 BHK"
                value={form.unitType}
                onChange={(e) => setForm({ ...form, unitType: e.target.value })}
              />
            </div>
            <div className="sm:col-span-1">
              <Label htmlFor="defaultRent">Default Rent (₹) *</Label>
              <Input
                id="defaultRent"
                type="number"
                required
                min={1}
                placeholder="15000"
                value={form.defaultRent}
                onChange={(e) =>
                  setForm({ ...form, defaultRent: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-1">
              <Label htmlFor="defaultDeposit">Default Deposit (₹)</Label>
              <Input
                id="defaultDeposit"
                type="number"
                min={0}
                placeholder="45000"
                value={form.defaultDeposit}
                onChange={(e) =>
                  setForm({ ...form, defaultDeposit: e.target.value })
                }
              />
            </div>
            <div className="flex items-end sm:col-span-1">
              <Button type="submit" className="w-full" disabled={loading}>
                <Plus className="h-4 w-4" />
                {loading ? "Adding..." : "Add Unit"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Units List */}
      <Card>
        <CardHeader>
          <CardTitle>All Units ({filteredUnits.length})</CardTitle>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="ALL">All Statuses</option>
            <option value="VACANT">Vacant</option>
            <option value="OCCUPIED">Occupied</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          {filteredUnits.length === 0 ? (
            <p className="p-5 text-sm text-[#737373]">
              No units match the selected filter.
            </p>
          ) : (
            <TableWrapper className="border-0 rounded-none">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Unit</TableTh>
                    <TableTh>Floor</TableTh>
                    <TableTh>Type</TableTh>
                    <TableTh>Current Tenant</TableTh>
                    <TableTh className="text-right">Default Rent</TableTh>
                    <TableTh className="text-right">Deposit</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh>Change Status</TableTh>
                  </TableRow>
                </TableHead>
                <tbody>
                  {filteredUnits.map((unit) => (
                    <TableRow key={unit.id}>
                      <TableTd className="font-medium">{unit.unitNumber}</TableTd>
                      <TableTd className="text-[#737373]">{unit.floor}</TableTd>
                      <TableTd className="text-[#737373]">{unit.unitType}</TableTd>
                      <TableTd>
                        {unit.tenantName || (
                          <span className="text-xs text-[#737373]">Vacant</span>
                        )}
                      </TableTd>
                      <TableTd className="text-right font-medium tabular-nums">
                        {formatINR(unit.defaultRent)}
                      </TableTd>
                      <TableTd className="text-right tabular-nums text-[#737373]">
                        {formatINR(unit.defaultDeposit)}
                      </TableTd>
                      <TableTd>
                        <Badge tone={getStatusTone(unit.status)}>
                          {unit.status}
                        </Badge>
                      </TableTd>
                      <TableTd>
                        <Select
                          value={unit.status}
                          onChange={(e) =>
                            handleStatusChange(unit.id, e.target.value)
                          }
                          className="h-8 w-36 text-xs"
                        >
                          <option value="VACANT">VACANT</option>
                          <option value="OCCUPIED">OCCUPIED</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </Select>
                      </TableTd>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
