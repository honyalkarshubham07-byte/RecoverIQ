import { Settings, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { RoleShell } from "@/components/role-shell";
import { CsvImportPanel } from "@/components/admin/csv-import-panel";
import { EmptyState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDemoModeFlag } from "@/features/cases/queries";
import { getExecutiveConfig } from "@/features/executive/queries";

export default async function ExecutiveConfigPage() {
  const [profile, demoMode, configRows] = await Promise.all([
    requireRole("executive"),
    getDemoModeFlag(),
    getExecutiveConfig(),
  ]);

  return (
    <RoleShell
      role="executive"
      userName={profile.full_name}
      userRoleLabel="Executive"
      demoMode={demoMode}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Configuration &amp; operations"
          description="Operational thresholds and administrative tools."
        />

        <Tabs defaultValue="thresholds">
          <TabsList>
            <TabsTrigger value="thresholds">Thresholds</TabsTrigger>
            <TabsTrigger value="import">CSV import</TabsTrigger>
            <TabsTrigger value="users">User administration</TabsTrigger>
          </TabsList>

          <TabsContent value="thresholds">
            {configRows.length === 0 ? (
              <EmptyState
                icon={Settings}
                message="No configuration keys found."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Key</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {configRows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="font-mono font-medium">
                        {row.key}
                      </TableCell>
                      <TableCell className="font-mono text-caption text-muted-foreground">
                        {JSON.stringify(row.value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="import">
            <CsvImportPanel />
          </TabsContent>

          <TabsContent value="users">
            <EmptyState
              icon={Users}
              message="Staff accounts are set up by an administrator during the pilot. Self-service user management is planned."
            />
          </TabsContent>
        </Tabs>
      </div>
    </RoleShell>
  );
}
