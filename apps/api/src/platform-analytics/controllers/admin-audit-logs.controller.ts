/**
 * @file admin-audit-logs.controller.ts
 * @module PlatformAnalytics/Controllers
 *
 * AdminAuditLogsController — serves GET /api/v1/admin/audit-logs, which the
 * admin "Audit Logs" page calls. Previously unimplemented (the page 404'd).
 * Returns a security-relevant action trail backed by PaymentLog.
 */
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlatformAnalyticsService } from '../services/platform-analytics.service';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PERM, ROLE_SLUGS } from '../../rbac/rbac.constants';

@ApiTags('Admin — Audit Logs')
@ApiBearerAuth('access-token')
@UseGuards(RolesGuard, PermissionGuard)
@Roles(ROLE_SLUGS.SUPER_ADMIN, ROLE_SLUGS.ADMIN)
@Permissions(PERM.ANALYTICS_VIEW)
@Controller('admin/audit-logs')
export class AdminAuditLogsController {
  constructor(private readonly analytics: PlatformAnalyticsService) {}

  @Get()
  @ApiOperation({ summary: 'Security-relevant action trail (payment approvals, rejections, refunds)' })
  async auditLogs(@Query('limit') limit?: string) {
    return this.analytics.auditLogs(limit ? Number(limit) : 100);
  }
}
