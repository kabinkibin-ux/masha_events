import { AuditLog } from '../models/index.js'

export async function writeAudit(req, action, resource, resourceId, changes = {}) {
  await AuditLog.create({
    actorId: req.session.adminId,
    action,
    resource,
    resourceId: String(resourceId || ''),
    ip: req.ip,
    changes,
  })
}
