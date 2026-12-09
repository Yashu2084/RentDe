"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";

export function SettingsClient({
  user,
  organization,
}: {
  user: { name: string; email: string; phone: string | null };
  organization: {
    name: string;
    businessEmail: string | null;
    businessPhone: string | null;
    businessAddress: string | null;
    gstNumber: string | null;
    panNumber: string | null;
    autoReminders: boolean;
    reminderDaysBefore: number;
  };
}) {
  const router = useRouter();
  const [profileName, setProfileName] = useState(user.name);
  const [profilePhone, setProfilePhone] = useState(user.phone ?? "");
  const [orgForm, setOrgForm] = useState({
    name: organization.name,
    businessEmail: organization.businessEmail ?? "",
    businessPhone: organization.businessPhone ?? "",
    businessAddress: organization.businessAddress ?? "",
    gstNumber: organization.gstNumber ?? "",
    panNumber: organization.panNumber ?? "",
    autoReminders: organization.autoReminders,
    reminderDaysBefore: String(organization.reminderDaysBefore),
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: profileName, phone: profilePhone || null }),
    });
    const d = await res.json();
    if (!res.ok) setErrorMsg(d.error || "Failed to update profile");
    else {
      setStatusMsg("Owner profile updated.");
      router.refresh();
    }
  }

  async function saveOrganization(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...orgForm,
        reminderDaysBefore: Number(orgForm.reminderDaysBefore || 3),
      }),
    });
    const d = await res.json();
    if (!res.ok) setErrorMsg(d.error || "Failed to update workspace settings");
    else {
      setStatusMsg("Workspace settings saved.");
      router.refresh();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "change_password", ...pwForm }),
    });
    const d = await res.json();
    if (!res.ok) setErrorMsg(d.error || "Failed to change password");
    else {
      setPwForm({ currentPassword: "", newPassword: "" });
      setStatusMsg("Password updated and other active sessions revoked.");
    }
  }

  async function runDailyJobsNow() {
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/jobs/daily", { method: "POST" });
    const d = await res.json();
    if (!res.ok) setErrorMsg(d.error || "Failed to run daily automation");
    else if (d.skipped) {
      setStatusMsg(`Daily job already completed for today (${d.job?.runKey}).`);
    } else {
      setStatusMsg(
        `Daily automation complete: ${d.summary?.totalInvoicesCreated ?? 0} invoice(s) generated, ${d.summary?.totalOverdueMarked ?? 0} overdue marked.`
      );
      router.refresh();
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {statusMsg ? (
        <div className="rounded-md border border-[#C9E6D5] bg-[#E9F5EE] px-4 py-3 text-xs text-[#1F7A4D]">
          {statusMsg}
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-4 py-3 text-xs text-[#B83A3A]">
          {errorMsg}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Workspace & Receipt Branding</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveOrganization} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Workspace / Company Name</Label>
                <Input
                  required
                  value={orgForm.name}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, name: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Business Email</Label>
                <Input
                  type="email"
                  value={orgForm.businessEmail}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, businessEmail: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Business Phone</Label>
                <Input
                  value={orgForm.businessPhone}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, businessPhone: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Reminder Days Before Due Date</Label>
                <Input
                  type="number"
                  min={0}
                  max={30}
                  value={orgForm.reminderDaysBefore}
                  onChange={(e) =>
                    setOrgForm({
                      ...orgForm,
                      reminderDaysBefore: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>GST Number (Optional)</Label>
                <Input
                  value={orgForm.gstNumber}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, gstNumber: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>PAN Number (Optional)</Label>
                <Input
                  value={orgForm.panNumber}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, panNumber: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <Label>Registered Business Address</Label>
              <Textarea
                value={orgForm.businessAddress}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, businessAddress: e.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#171717]">
              <input
                type="checkbox"
                checked={orgForm.autoReminders}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, autoReminders: e.target.checked })
                }
              />
              Enable automatic daily billing, overdue detection, and expiry reminders
            </label>
            <div className="flex justify-between items-center pt-2">
              <Button type="button" variant="outline" onClick={runDailyJobsNow}>
                Run Daily Automation Now
              </Button>
              <Button type="submit">Save Workspace Settings</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Owner Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div>
                <Label>Email</Label>
                <Input value={user.email} disabled />
              </div>
              <div>
                <Label>Full Name</Label>
                <Input
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                />
              </div>
              <Button type="submit">Update Profile</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-4">
              <div>
                <Label>Current Password</Label>
                <Input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, currentPassword: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>New Password (min 8 chars)</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, newPassword: e.target.value })
                  }
                />
              </div>
              <Button type="submit" variant="outline">
                Change Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
