"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge, getStatusTone } from "@/components/ui/badge";

interface TenantChoice {
  id: string;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  propertyName: string;
  unitNumber: string;
  monthlyRent: string;
}

interface TemplateChoice {
  id: string;
  name: string;
  type: string;
  channel: string;
  subject: string | null;
  body: string;
}

export function NotificationsClient({
  tenants,
  templates,
  providers,
}: {
  tenants: TenantChoice[];
  templates: TemplateChoice[];
  providers: { inApp: boolean; email: boolean; whatsapp: boolean; sms: boolean };
}) {
  const router = useRouter();
  const [selectedTenantId, setSelectedTenantId] = useState(tenants[0]?.id ?? "");
  const [channel, setChannel] = useState<"IN_APP" | "EMAIL" | "WHATSAPP" | "SMS">(
    "IN_APP"
  );
  const [type, setType] = useState("RENT_DUE");
  const [subject, setSubject] = useState("Monthly Rent Reminder");
  const [message, setMessage] = useState(
    tenants[0]
      ? `Hello ${tenants[0].fullName}, your monthly rent of ₹${Number(tenants[0].monthlyRent).toLocaleString("en-IN")} for ${tenants[0].propertyName}, Unit ${tenants[0].unitNumber}, is due on the 5th. Thank you.`
      : ""
  );
  const [scheduledFor, setScheduledFor] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");

  const activeTenant = tenants.find((t) => t.id === selectedTenantId);

  function applyTenantAndTemplate(tenantId: string, tpl?: TemplateChoice) {
    const t = tenants.find((x) => x.id === tenantId);
    if (!t) return;
    const raw =
      tpl?.body ??
      "Hello {{tenantName}}, your monthly rent of {{amount}} for {{propertyName}}, Unit {{unitNumber}}, is due. Thank you.";
    const rendered = raw
      .replaceAll("{{tenantName}}", t.fullName)
      .replaceAll(
        "{{amount}}",
        `₹${Number(t.monthlyRent).toLocaleString("en-IN")}`
      )
      .replaceAll("{{propertyName}}", t.propertyName)
      .replaceAll("{{unitNumber}}", t.unitNumber)
      .replaceAll("{{dueDate}}", "5th of the month");
    setMessage(rendered);
    if (tpl?.subject) setSubject(tpl.subject);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const recipientAddress =
        channel === "EMAIL"
          ? activeTenant?.email ?? null
          : channel === "WHATSAPP" || channel === "SMS"
            ? activeTenant?.mobileNumber ?? null
            : null;

      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant?.id ?? null,
          type,
          channel,
          recipientName: activeTenant?.fullName ?? "Workspace Owner",
          recipientAddress,
          subject,
          message,
          scheduledFor: scheduledFor || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error}`);
        return;
      }
      setFeedback(
        `Notification recorded with status: ${data.notification.status}${
          data.notification.errorMessage
            ? ` (${data.notification.errorMessage})`
            : ""
        }`
      );
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function saveTemplate(id: string) {
    await fetch("/api/notifications/templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, body: editingBody }),
    });
    setEditingTplId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Provider Status Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#EAEAEA] bg-white p-4 text-xs">
        <span className="font-semibold text-[#171717]">
          Configured Channels:
        </span>
        <Badge tone="success">In-App: Active</Badge>
        <Badge tone={providers.email ? "success" : "warning"}>
          Email (Resend): {providers.email ? "Configured" : "Not configured"}
        </Badge>
        <Badge tone={providers.whatsapp ? "success" : "warning"}>
          WhatsApp API: {providers.whatsapp ? "Configured" : "Not configured"}
        </Badge>
        <Badge tone={providers.sms ? "success" : "warning"}>
          SMS Gateway: {providers.sms ? "Configured" : "Not configured"}
        </Badge>
      </div>

      {/* Send / Schedule Composer */}
      <Card>
        <CardHeader>
          <CardTitle>Compose & Preview Tenant Notification</CardTitle>
        </CardHeader>
        <CardContent>
          {feedback ? (
            <div className="mb-4 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-3 py-2 text-xs text-[#171717]">
              {feedback}
            </div>
          ) : null}

          <form onSubmit={handleSend} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label>Tenant</Label>
                <Select
                  value={selectedTenantId}
                  onChange={(e) => {
                    setSelectedTenantId(e.target.value);
                    applyTenantAndTemplate(e.target.value);
                  }}
                >
                  <option value="">Workspace Owner (In-App)</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.unitNumber})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Channel</Label>
                <Select
                  value={channel}
                  onChange={(e) =>
                    setChannel(
                      e.target.value as "IN_APP" | "EMAIL" | "WHATSAPP" | "SMS"
                    )
                  }
                >
                  <option value="IN_APP">In-App Owner Log</option>
                  <option value="EMAIL">Email</option>
                  <option value="WHATSAPP">WhatsApp Business API</option>
                  <option value="SMS">SMS</option>
                </Select>
              </div>
              <div>
                <Label>Notification Type</Label>
                <Select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="RENT_DUE">Rent Due</option>
                  <option value="RENT_OVERDUE">Rent Overdue</option>
                  <option value="PAYMENT_CONFIRMATION">
                    Payment Confirmation
                  </option>
                  <option value="RENT_INCREASE">Rent Increase</option>
                  <option value="RENT_DECREASE">Rent Decrease</option>
                  <option value="AGREEMENT_EXPIRY">Agreement Expiry</option>
                  <option value="ANNOUNCEMENT">Announcement</option>
                </Select>
              </div>
              <div>
                <Label>Schedule (Optional)</Label>
                <Input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Subject</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <Label>Message Preview</Label>
              <Textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={loading}>
                <Send className="h-4 w-4" />
                {scheduledFor ? "Schedule Notification" : "Send Notification"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Editable Templates */}
      <Card>
        <CardHeader>
          <CardTitle>Message Templates ({templates.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-md border border-[#EAEAEA] p-3 text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[#171717]">
                  {tpl.name}{" "}
                  <Badge tone={getStatusTone("INFO")}>{tpl.channel}</Badge>
                </div>
                <div className="flex gap-2">
                  {activeTenant ? (
                    <button
                      type="button"
                      onClick={() => applyTenantAndTemplate(activeTenant.id, tpl)}
                      className="text-[#176B52] font-medium hover:underline"
                    >
                      Load into Composer
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTplId(tpl.id);
                      setEditingBody(tpl.body);
                    }}
                    className="text-[#4778A8] font-medium hover:underline"
                  >
                    Edit
                  </button>
                </div>
              </div>
              {editingTplId === tpl.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editingBody}
                    onChange={(e) => setEditingBody(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => saveTemplate(tpl.id)}
                    >
                      Save Template
                    </Button>
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      onClick={() => setEditingTplId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-[#737373]">{tpl.body}</p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
