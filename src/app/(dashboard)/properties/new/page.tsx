"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/empty-state";

export default function NewPropertyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    propertyType: "APARTMENT",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pinCode: "",
    numberOfFloors: "1",
    totalUnitsTarget: "1",
    ownershipDetails: "",
    description: "",
    notes: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          numberOfFloors: Number(form.numberOfFloors),
          totalUnitsTarget: Number(form.totalUnitsTarget),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add property");
        return;
      }
      router.push(`/properties/${data.property.id}/units`);
      router.refresh();
    } catch {
      setError("Network error while saving property.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/properties"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Properties
        </Link>
      </div>

      <PageHeader
        title="Add New Property"
        description="Register a building, apartment, shop, or house in your workspace."
      />

      <Card className="max-w-3xl">
        <CardContent className="p-6">
          {error ? (
            <div className="mb-4 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Property Name *</Label>
                <Input
                  id="name"
                  required
                  placeholder="Green Residency"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="propertyType">Property Type *</Label>
                <Select
                  id="propertyType"
                  value={form.propertyType}
                  onChange={(e) =>
                    setForm({ ...form, propertyType: e.target.value })
                  }
                >
                  <option value="APARTMENT">Apartment</option>
                  <option value="INDEPENDENT_HOUSE">Independent House</option>
                  <option value="RESIDENTIAL_BUILDING">Residential Building</option>
                  <option value="COMMERCIAL_BUILDING">Commercial Building</option>
                  <option value="SHOP">Shop</option>
                  <option value="OFFICE">Office</option>
                  <option value="PG">PG</option>
                  <option value="HOSTEL">Hostel</option>
                  <option value="OTHER">Other</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="addressLine1">Address Line 1 *</Label>
              <Input
                id="addressLine1"
                required
                placeholder="42, 4th Cross, Indiranagar"
                value={form.addressLine1}
                onChange={(e) =>
                  setForm({ ...form, addressLine1: e.target.value })
                }
              />
            </div>

            <div>
              <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
              <Input
                id="addressLine2"
                placeholder="Near Metro Station"
                value={form.addressLine2}
                onChange={(e) =>
                  setForm({ ...form, addressLine2: e.target.value })
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  required
                  placeholder="Bengaluru"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  required
                  placeholder="Karnataka"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="pinCode">PIN Code *</Label>
                <Input
                  id="pinCode"
                  required
                  pattern="[1-9][0-9]{5}"
                  placeholder="560038"
                  value={form.pinCode}
                  onChange={(e) =>
                    setForm({ ...form, pinCode: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="numberOfFloors">Number of Floors</Label>
                <Input
                  id="numberOfFloors"
                  type="number"
                  min={1}
                  value={form.numberOfFloors}
                  onChange={(e) =>
                    setForm({ ...form, numberOfFloors: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="totalUnitsTarget">Planned Total Units</Label>
                <Input
                  id="totalUnitsTarget"
                  type="number"
                  min={1}
                  value={form.totalUnitsTarget}
                  onChange={(e) =>
                    setForm({ ...form, totalUnitsTarget: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ownershipDetails">Ownership Details</Label>
              <Input
                id="ownershipDetails"
                placeholder="Sole Owner / Jointly Held / Partnership"
                value={form.ownershipDetails}
                onChange={(e) =>
                  setForm({ ...form, ownershipDetails: e.target.value })
                }
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Key amenities, parking details, water/power notes..."
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>

            <div>
              <Label htmlFor="notes">Internal Notes</Label>
              <Textarea
                id="notes"
                placeholder="Private notes for property management..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link href="/properties">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving Property..." : "Save & Add Units"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
