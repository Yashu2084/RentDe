"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function DashboardCharts({
  monthlySeries,
  propertyIncome,
}: {
  monthlySeries: Array<{ month: string; expected: number; collected: number }>;
  propertyIncome: Array<{ property: string; expected: number; collected: number }>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Expected vs Collected Rent (6 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#737373" }} />
                <YAxis tick={{ fontSize: 11, fill: "#737373" }} />
                <Tooltip
                  formatter={(value: number) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="expected"
                  name="Expected"
                  fill="#4778A8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="collected"
                  name="Collected"
                  fill="#176B52"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monthly Collection Trend & Property Income</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            {propertyIncome.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={propertyIncome}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                  <XAxis dataKey="property" tick={{ fontSize: 11, fill: "#737373" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#737373" }} />
                  <Tooltip
                    formatter={(value: number) =>
                      `₹${Number(value).toLocaleString("en-IN")}`
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="collected"
                    name="Collected Rent"
                    fill="#176B52"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#737373" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#737373" }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="collected"
                    stroke="#176B52"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
