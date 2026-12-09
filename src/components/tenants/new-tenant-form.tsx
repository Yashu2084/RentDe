"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

interface PropertyOption {
  id: string;
  name: string;
  units: Array<{
    id: string;
    unitNumber: string;
    defaultRent: string;
    defaultDeposit: string;
    status: string;
    allowSharedOccupancy: boolean;
  }>;
}

export function NewTenantForm({
  properties,
  defaultPropertyId,
}: {
  properties: PropertyOption[];
  defaultPropertyId?: string;
}) {
  const router = useRouter();
  const [assignNow, setAssignNow] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialPropId = defaultPropertyId || properties[0]?.id || "";
  const initialUnits =
    properties.find((p) => p.id === initialPropId)?.units.filter(
      (u) => u.status === "VACANT" || u.allowSharedOccupancy
    ) ?? [];

  const [form, setForm] = useState({
    fullName: "",
    mobileNumber: "",
    email: "",
    permanentAddress: "",
    emergencyName: "",
    emergencyPhone: "",
    idType: "Aadhaar",
    idReference: "",
    notes: "",
    propertyId: initialPropId,
    unitId: initialUnits[0]?.id ?? "",
    monthlyRent: initialUnits[0]?.defaultRent ?? "",
    additionalCharges: "0",
    securityDepositAmount: initialUnits[0]?.defaultDeposit ?? "",
    depositCollected: true,
    rentDueDay: "5",
    billingFrequency: "MONTHLY",
    occupantsCount: "1",
    moveInDate: new Date().toISOString().slice(0, 10),
    agreementStartDate: new Date().toISOString().slice(0, 10),
    agreementEndDate: "",
  });

  const selectedProperty = properties.find((p) => p.id === form.propertyId);
  const eligibleUnits =
    selectedProperty?.units.filter(
      (u) => u.status === "VACANT" || u.allowSharedOccupancy
    ) ?? [];

  function handlePropertyChange(propertyId: string) {
    const prop = properties.find((p) => p.id === propertyId);
    const units =
      prop?.units.filter(
        (u) => u.status === "VACANT" || u.allowSharedOccupancy
      ) ?? [];
    const first = units[0];
    setForm((prev) => ({
      ...prev,
      propertyId,
      unitId: first?.id ?? "",
      monthlyRent: first?.defaultRent ?? "",
      securityDepositAmount: first?.defaultDeposit ?? "",
    }));
  }

  function handleUnitChange(unitId: string) {
    const unit = selectedProperty?.units.find((u) => u.id === unitId);
    setForm((prev) => ({
      ...prev,
      unitId,
      monthlyRent: unit?.defaultRent ?? prev.monthlyRent,
      securityDepositAmount: unit?.defaultDeposit ?? prev.securityDepositAmount,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: Record<string, unknown> = {
        fullName: form.fullName,
        mobileNumber: form.mobileNumber,
        email: form.email || null,
        permanentAddress: form.permanentAddress || null,
        emergencyName: form.emergencyName || null,
        emergencyPhone: form.emergencyPhone || null,
        idType: form.idType || null,
        idReference: form.idReference || null,
        notes: form.notes || null,
      };

      if (assignNow) {
        if (!form.propertyId || !form.unitId) {
          setError("Select a property and an available unit to assign.");
          setLoading(false);
          return;
        }
        payload.tenancy = {
          propertyId: form.propertyId,
          unitId: form.unitId,
          monthlyRent: Number(form.monthlyRent),
          additionalCharges: Number(form.additionalCharges || 0),
          securityDepositAmount: Number(form.securityDepositAmount || 0),
          depositCollected: form.depositCollected,
          rentDueDay: Number(form.rentDueDay || 5),
          billingFrequency: form.billingFrequency,
          occupantsCount: Number(form.occupantsCount || 1),
          moveInDate: form.moveInDate,
          agreementStartDate: form.agreementStartDate || null,
          agreementEndDate: form.agreementEndDate || null,
        };
      }

      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to register tenant");
        return;
      }

      router.push(`/tenants/${data.tenant.id}`);
      router.refresh();
    } catch {
      setError("Network error while registering tenant.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {error ? (
        <div className="rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-4 py-3 text-xs text-[#B83A3A]">
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Personal & Identification Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                required
                placeholder="Rahul Verma"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="mobileNumber">Mobile Number *</Label>
              <Input
                id="mobileNumber"
                required
                placeholder="+91 98765 43210"
                value={form.mobileNumber}
                onChange={(e) =>
                  setForm({ ...form, mobileNumber: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="rahul@example.in"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="idType">ID Type</Label>
              <Select
                id="idType"
                value={form.idType}
                onChange={(e) => setForm({ ...form, idType: e.target.value })}
              >
                <option value="Aadhaar">Aadhaar</option>
                <option value="PAN">PAN Card</option>
                <option value="Passport">Passport</option>
                <option value="Driving Licence">Driving Licence</option>
                <option value="Voter ID">Voter ID</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="idReference">ID Reference / Masked Number</Label>
              <Input
                id="idReference"
                placeholder="XXXX-XXXX-4521"
                value={form.idReference}
                onChange={(e) =>
                  setForm({ ...form, idReference: e.target.value })
                }
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="emergencyName">Emergency Contact Name</Label>
              <Input
                id="emergencyName"
                placeholder="Suresh Verma"
                value={form.emergencyName}
                onChange={(e) =>
                  setForm({ ...form, emergencyName: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="emergencyPhone">Emergency Contact Phone</Label>
              <Input
                id="emergencyPhone"
                placeholder="+91 98765 00000"
                value={form.emergencyPhone}
                onChange={(e) =>
                  setForm({ ...form, emergencyPhone: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="permanentAddress">Permanent Address</Label>
            <Textarea
              id="permanentAddress"
              placeholder="Home address for records and agreement"
              value={form.permanentAddress}
              onChange={(e) =>
                setForm({ ...form, permanentAddress: e.target.value })
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Unit Assignment & Rental Terms</CardTitle>
          <label className="flex items-center gap-2 text-xs font-medium text-[#171717]">
            <input
              type="checkbox"
              checked={assignNow}
              onChange={(e) => setAssignNow(e.target.checked)}
              className="rounded border-[#EAEAEA] text-[#176B52]"
            />
            Assign to rental unit now
          </label>
        </CardHeader>
        {assignNow ? (
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="propertyId">Property *</Label>
                <Select
                  id="propertyId"
                  value={form.propertyId}
                  onChange={(e) => handlePropertyChange(e.target.value)}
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
                <Label htmlFor="unitId">Available Unit *</Label>
                <Select
                  id="unitId"
                  value={form.unitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                >
                  <option value="">Select unit...</option>
                  {eligibleUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unitNumber} ({u.status})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label htmlFor="monthlyRent">Monthly Rent (₹) *</Label>
                <Input
                  id="monthlyRent"
                  type="number"
                  required={assignNow}
                  min={1}
                  value={form.monthlyRent}
                  onChange={(e) =>
                    setForm({ ...form, monthlyRent: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="additionalCharges">Maintenance/Charges (₹)</Label>
                <Input
                  id="additionalCharges"
                  type="number"
                  min={0}
                  value={form.additionalCharges}
                  onChange={(e) =>
                    setForm({ ...form, additionalCharges: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="securityDepositAmount">Security Deposit (₹)</Label>
                <Input
                  id="securityDepositAmount"
                  type="number"
                  min={0}
                  value={form.securityDepositAmount}
                  onChange={(e) =>
                    setForm({ ...form, securityDepositAmount: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="rentDueDay">Due Day (1-31)</Label>
                <Input
                  id="rentDueDay"
                  type="number"
                  min={1}
                  max={31}
                  value={form.rentDueDay}
                  onChange={(e) =>
                    setForm({ ...form, rentDueDay: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label htmlFor="moveInDate">Move-in Date *</Label>
                <Input
                  id="moveInDate"
                  type="date"
                  required={assignNow}
                  value={form.moveInDate}
                  onChange={(e) =>
                    setForm({ ...form, moveInDate: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="agreementStartDate">Agreement Start</Label>
                <Input
                  id="agreementStartDate"
                  type="date"
                  value={form.agreementStartDate}
                  onChange={(e) =>
                    setForm({ ...form, agreementStartDate: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="agreementEndDate">Agreement End</Label>
                <Input
                  id="agreementEndDate"
                  type="date"
                  value={form.agreementEndDate}
                  onChange={(e) =>
                    setForm({ ...form, agreementEndDate: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="billingFrequency">Billing Frequency</Label>
                <Select
                  id="billingFrequency"
                  value={form.billingFrequency}
                  onChange={(e) =>
                    setForm({ ...form, billingFrequency: e.target.value })
                  }
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                </Select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#171717]">
              <input
                type="checkbox"
                checked={form.depositCollected}
                onChange={(e) =>
                  setForm({ ...form, depositCollected: e.target.checked })
                }
              />
              Security deposit already collected from tenant
            </label>
          </CardContent>
        ) : null}
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link href="/tenants">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Register Tenant"}
        </Button>
      </div>
    </form>
  );
}
